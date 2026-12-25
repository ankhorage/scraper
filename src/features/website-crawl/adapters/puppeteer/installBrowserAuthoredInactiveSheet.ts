import type {
  BrowserAuthoredContext,
  BrowserAuthoredEntry,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperWalkInactiveSheet: (
    sheet: CSSStyleSheet,
    context: BrowserAuthoredContext,
  ) => BrowserAuthoredEntry[];
}

/*** Install walking of sheets that take no part in the cascade now but may replace a color later. */
export const installBrowserAuthoredInactiveSheet = (): void => {
  globalThis.__ankhorageScraperWalkInactiveSheet = (sheet, context) => {
    try {
      return globalThis
        .__ankhorageScraperWalkRules(sheet.cssRules, { ...context, applies: false })
        .filter((entry) => entry.kind === 'rule');
    } catch {
      return [];
    }
  };
};
