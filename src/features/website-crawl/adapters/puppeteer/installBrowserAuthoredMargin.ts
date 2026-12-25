import type { WebsiteAuthoredMargin } from '@ankhorage/contracts/website';

import type { BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredMargin: (
    element: Element,
    index: BrowserAuthoredIndex,
  ) => WebsiteAuthoredMargin;
}

/*** Install per-side authored margin evidence, since computed margins resolve `auto` to pixels. */
export const installBrowserAuthoredMargin = (): void => {
  globalThis.__ankhorageScraperAuthoredMargin = (element, index) => {
    const side = (name: keyof WebsiteAuthoredMargin) =>
      globalThis.__ankhorageScraperAuthoredValue(element, index, `margin-${name}`);
    return { bottom: side('bottom'), left: side('left'), right: side('right'), top: side('top') };
  };
};
