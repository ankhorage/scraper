import type { WebsiteBackgroundOrigin } from '@ankhorage/contracts/website';

import type { AuthoredProperty, BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredThemeOrigin: (
    element: Element,
    index: BrowserAuthoredIndex,
    property: AuthoredProperty,
    value: string,
  ) => Extract<WebsiteBackgroundOrigin, { readonly kind: 'theme' }> | null;
}

/*** Install theme-dependent color origin classification shared by background and foreground. */
export const installBrowserAuthoredThemeOrigin = (): void => {
  globalThis.__ankhorageScraperAuthoredThemeOrigin = (element, index, property, value) =>
    /\b(var|light-dark|env)\(/i.test(value)
      ? {
          declaration: globalThis.__ankhorageScraperAuthoredValue(element, index, property),
          kind: 'theme',
          reference: /^var\(\s*(--[^\s),]+)\s*(,[^)]*)?\)$/i.exec(value)?.[1] ?? value,
        }
      : null;
};
