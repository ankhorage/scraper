import type { HTTPRequest, Page } from 'puppeteer';

import { assertPuppeteerPublicUrlAsync } from './assertPuppeteerPublicUrlAsync.js';

/*** Block browser navigation outside the crawl origin and all unsafe public-network requests. */
export const blockPuppeteerUnsafeRequestsAsync = async (
  page: Page,
  options: { readonly allowPrivateHostsForTests?: boolean },
  origin: string,
  isNavigationAllowedAsync: (url: string) => Promise<boolean>,
): Promise<void> => {
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    void continuePuppeteerPublicRequestAsync(request, options, origin, isNavigationAllowedAsync);
  });
};

/*** Continue an individually validated browser request or abort it before network I/O. */
const continuePuppeteerPublicRequestAsync = async (
  request: HTTPRequest,
  options: { readonly allowPrivateHostsForTests?: boolean },
  origin: string,
  isNavigationAllowedAsync: (url: string) => Promise<boolean>,
): Promise<void> => {
  try {
    const url = request.url();
    if (url.startsWith('data:') || url.startsWith('blob:')) return request.continue();
    if (request.isNavigationRequest()) {
      if (new URL(url).origin !== origin)
        throw new Error('Navigation left the permitted crawl origin');
      if (!(await isNavigationAllowedAsync(url))) throw new Error('robots.txt disallowed this URL');
    }
    await assertPuppeteerPublicUrlAsync(url, options);
    return request.continue();
  } catch {
    return request.abort('blockedbyclient');
  }
};
