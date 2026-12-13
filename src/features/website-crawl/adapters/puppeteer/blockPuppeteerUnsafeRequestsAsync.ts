import type { HTTPRequest, Page } from 'puppeteer';

import { assertPuppeteerPublicUrlAsync } from './assertPuppeteerPublicUrlAsync.js';

/*** Block browser navigation outside the crawl origin and all unsafe public-network requests. */
export const blockPuppeteerUnsafeRequestsAsync = async (
  page: Page,
  options: { readonly allowPrivateHostsForTests?: boolean },
  origin: string,
): Promise<void> => {
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    void continuePuppeteerPublicRequestAsync(request, options, origin);
  });
};

/*** Continue an individually validated browser request or abort it before network I/O. */
const continuePuppeteerPublicRequestAsync = async (
  request: HTTPRequest,
  options: { readonly allowPrivateHostsForTests?: boolean },
  origin: string,
): Promise<void> => {
  try {
    const url = request.url();
    if (url.startsWith('data:') || url.startsWith('blob:')) return request.continue();
    if (request.isNavigationRequest() && new URL(url).origin !== origin)
      throw new Error('Navigation left the permitted crawl origin');
    await assertPuppeteerPublicUrlAsync(url, options);
    return request.continue();
  } catch {
    return request.abort('blockedbyclient');
  }
};
