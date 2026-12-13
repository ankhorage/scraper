import type { Browser, Page } from 'puppeteer';

import type { ResolvePageInput } from '../../ports/CapturePagePort.js';

interface ResolvePuppeteerPageInput {
  readonly assertBoundedDocumentAsync: (page: Page, maxBytes: number) => Promise<void>;
  readonly assertPublicUrlAsync: (url: string) => Promise<void>;
  readonly blockUnsafeRequestsAsync: (
    page: Page,
    origin: string,
    isNavigationAllowedAsync: (url: string) => Promise<boolean>,
  ) => Promise<void>;
  readonly browser: Browser;
  readonly input: ResolvePageInput;
}

/*** Resolve one bounded browser navigation before responsive work establishes page identity. */
export const resolvePuppeteerPageAsync = async ({
  assertBoundedDocumentAsync,
  assertPublicUrlAsync,
  blockUnsafeRequestsAsync,
  browser,
  input,
}: ResolvePuppeteerPageInput): Promise<{ readonly url: string }> => {
  await assertPublicUrlAsync(input.url);
  const page = await browser.newPage();
  try {
    await page.setViewport({ height: input.viewport.height, width: input.viewport.width });
    await blockUnsafeRequestsAsync(page, input.origin, input.isNavigationAllowedAsync);
    await page.goto(input.url, { timeout: input.timeoutMs, waitUntil: 'networkidle2' });
    await assertPublicUrlAsync(page.url());
    await assertBoundedDocumentAsync(page, input.maxBytes);
    return { url: page.url() };
  } finally {
    await page.close();
  }
};
