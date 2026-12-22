import type { WebsiteAuthoredValue } from '@ankhorage/contracts/website';

import type {
  AuthoredProperty,
  BrowserAuthoredIndex,
  BrowserAuthoredResolution,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredTextDecoration: (
    element: Element,
    index: BrowserAuthoredIndex,
  ) => WebsiteAuthoredValue;
  var __ankhorageScraperAuthoredValue: (
    element: Element,
    index: BrowserAuthoredIndex,
    property: AuthoredProperty,
  ) => WebsiteAuthoredValue;
}

/*** Install conversion from one proven authored declaration into portable authored-value evidence. */
export const installBrowserAuthoredValue = (): void => {
  const wideKeywords = ['inherit', 'initial', 'revert', 'revert-layer', 'unset'];
  const value = (
    element: Element,
    index: BrowserAuthoredIndex,
    resolution: Extract<BrowserAuthoredResolution, { readonly kind: 'value' }>,
    property: AuthoredProperty,
  ): WebsiteAuthoredValue =>
    resolution.borderPart === undefined
      ? globalThis.__ankhorageScraperAuthoredWithReferences(
          element,
          index,
          resolution,
          property.startsWith('flex-'),
        )
      : globalThis.__ankhorageScraperAuthoredBorderValue(element, index, resolution);
  globalThis.__ankhorageScraperAuthoredValue = (element, index, property) => {
    const resolution = globalThis.__ankhorageScraperResolveAuthored(element, index, property);
    return resolution.kind !== 'value' || wideKeywords.includes(resolution.value.toLowerCase())
      ? { status: 'unknown' }
      : value(element, index, resolution, property);
  };
  globalThis.__ankhorageScraperAuthoredTextDecoration = (element, index) =>
    globalThis.__ankhorageScraperAuthoredValue(element, index, 'text-decoration');
};
