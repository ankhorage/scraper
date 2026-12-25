import type { Page } from 'puppeteer';

/*** Read every element's resolved colors under both preferred color schemes, then restore the capture scheme. */
export const captureSchemeColorsAsync = async (page: Page): Promise<void> => {
  try {
    for (const scheme of ['dark', 'light'] as const) {
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]);
      await page.evaluate((emulated) => {
        globalThis.__ankhorageScraperReadSchemeColors(emulated);
      }, scheme);
    }
  } finally {
    await page.emulateMediaFeatures();
    await page.evaluate(() => globalThis.__ankhorageScraperSettleColors());
  }
};
