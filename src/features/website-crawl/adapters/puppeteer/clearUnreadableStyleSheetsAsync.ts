import type { CDPSession, Page } from 'puppeteer';

import { isFontFaceOnlyStyleSheet } from '../../domain/isFontFaceOnlyStyleSheet.js';

/** Upper bound on inspected unreadable sheets and on the text read from each of them. */
const maxSheets = 32;
const maxSheetCharacters = 1_000_000;

interface SheetHeader {
  readonly isInline: boolean;
  readonly origin: string;
  readonly sourceURL: string;
  readonly styleSheetId: string;
}

/** Read the text of one stylesheet from the browser's own copy; false when it cannot be shown to be font-only. */
const isFontOnlyHeaderAsync = async (
  session: CDPSession,
  header: SheetHeader,
): Promise<boolean> => {
  if (header.isInline || header.origin !== 'regular') return false;
  const { text } = await session.send('CSS.getStyleSheetText', {
    styleSheetId: header.styleSheetId,
  });
  return text.length <= maxSheetCharacters && isFontFaceOnlyStyleSheet(text);
};

/** Collect the stylesheet headers the browser already holds, without requesting anything new. */
const readHeadersAsync = async (session: CDPSession): Promise<readonly SheetHeader[]> => {
  const headers: SheetHeader[] = [];
  session.on('CSS.styleSheetAdded', ({ header }) => headers.push(header));
  await session.send('DOM.enable');
  // Enabling the domain replays one event per loaded stylesheet.
  await session.send('CSS.enable');
  return headers;
};

/*** Show from the browser's own stylesheet text that unreadable cross-origin sheets hold only font faces, then record their addresses so the cascade need not treat them as hidden style rules. Sheets that cannot be matched or verified stay unreadable. */
export const clearUnreadableStyleSheetsAsync = async (page: Page): Promise<readonly string[]> => {
  const { fontAssets, unreadable } = await page.evaluate(() => ({
    fontAssets: globalThis.__ankhorageScraperReadFontAssetUrls(),
    unreadable: globalThis.__ankhorageScraperBuildAuthoredIndex(false).unreadableSheets,
  }));
  const hrefs = [...new Set(unreadable.filter((href): href is string => href !== null))];
  if (hrefs.length === 0 || hrefs.length > maxSheets) return fontAssets;
  const session = await page.createCDPSession();
  try {
    const headers = await readHeadersAsync(session);
    const verdicts = await Promise.all(
      hrefs.map(async (href) => {
        const matching = headers.filter((header) => header.sourceURL === href);
        const fontOnly = await Promise.all(
          matching.map((header) => isFontOnlyHeaderAsync(session, header)),
        );
        return matching.length > 0 && fontOnly.every(Boolean) ? [href] : [];
      }),
    );
    await page.evaluate((cleared) => {
      globalThis.__ankhorageScraperClearedSheets = cleared;
    }, verdicts.flat());
  } finally {
    await session.detach();
  }
  return fontAssets;
};
