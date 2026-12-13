import type { Page } from 'puppeteer';

/*** Enforce the configured HTML-byte limit in the rendered browser document. */
export const assertPuppeteerBoundedDocumentAsync = async (
  page: Page,
  maxBytes: number,
): Promise<void> => {
  const bytes = await page.evaluate(
    () => new TextEncoder().encode(document.documentElement.outerHTML).byteLength,
  );
  if (bytes > maxBytes) throw new Error('Page exceeds configured byte limit');
};
