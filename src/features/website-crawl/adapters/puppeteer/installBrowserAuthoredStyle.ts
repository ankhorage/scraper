import type { WebsiteAuthoredStyle, WebsiteAuthoredValue } from '@ankhorage/contracts/website';

import type { AuthoredProperty, BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperExtractAuthored: (
    element: Element,
    index: BrowserAuthoredIndex,
  ) => WebsiteAuthoredStyle;
}

/*** Install authored layout, background, and color-scheme extraction for one element. */
export const installBrowserAuthoredStyle = (): void => {
  const wideKeywords = ['inherit', 'initial', 'revert', 'revert-layer', 'unset'];
  const authored = (
    element: Element,
    index: BrowserAuthoredIndex,
    property: AuthoredProperty,
  ): WebsiteAuthoredValue => {
    const resolution = globalThis.__ankhorageScraperResolveAuthored(element, index, property);
    if (resolution.kind !== 'value' || wideKeywords.includes(resolution.value.toLowerCase())) {
      return { status: 'unknown' };
    }
    return globalThis.__ankhorageScraperAuthoredWithReferences(
      element,
      index,
      resolution,
      property.startsWith('flex-'),
    );
  };
  /** The scheme the browser actually rendered this capture under. */
  const rendered = (): 'dark' | 'light' | 'unknown' => {
    if (matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'unknown';
  };
  globalThis.__ankhorageScraperExtractAuthored = (element, index) => ({
    background: globalThis.__ankhorageScraperAuthoredBackground(element, index),
    colorScheme: {
      declared: authored(element, index, 'color-scheme'),
      emulated: rendered(),
      variants: index.hasInaccessibleSheet ? null : index.colorSchemeVariants,
    },
    layout: {
      aspectRatio: authored(element, index, 'aspect-ratio'),
      flexBasis: authored(element, index, 'flex-basis'),
      flexGrow: authored(element, index, 'flex-grow'),
      flexShrink: authored(element, index, 'flex-shrink'),
      gap: authored(element, index, 'gap'),
      gridTemplateColumns: authored(element, index, 'grid-template-columns'),
      height: authored(element, index, 'height'),
      maxWidth: authored(element, index, 'max-width'),
      minWidth: authored(element, index, 'min-width'),
      objectFit: authored(element, index, 'object-fit'),
      objectPosition: authored(element, index, 'object-position'),
      width: authored(element, index, 'width'),
    },
  });
};
