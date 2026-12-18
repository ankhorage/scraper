import type { WebsiteAuthoredStyle } from '@ankhorage/contracts/website';

import type { BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperExtractAuthored: (
    element: Element,
    index: BrowserAuthoredIndex,
  ) => WebsiteAuthoredStyle;
}

/*** Install authored layout, divider, background, and color-scheme extraction for one element. */
export const installBrowserAuthoredStyle = (): void => {
  /** The scheme the browser actually rendered this capture under. */
  const rendered = (): 'dark' | 'light' | 'unknown' => {
    if (matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'unknown';
  };
  globalThis.__ankhorageScraperExtractAuthored = (element, index) => ({
    background: globalThis.__ankhorageScraperAuthoredBackground(element, index),
    colorScheme: {
      declared: globalThis.__ankhorageScraperAuthoredValue(element, index, 'color-scheme'),
      emulated: rendered(),
      variants: index.hasInaccessibleSheet ? null : index.colorSchemeVariants,
    },
    divider: {
      color: globalThis.__ankhorageScraperAuthoredValue(element, index, 'border-color'),
      style: globalThis.__ankhorageScraperAuthoredValue(element, index, 'border-style'),
      width: globalThis.__ankhorageScraperAuthoredValue(element, index, 'border-width'),
    },
    layout: {
      alignItems: globalThis.__ankhorageScraperAuthoredValue(element, index, 'align-items'),
      aspectRatio: globalThis.__ankhorageScraperAuthoredValue(element, index, 'aspect-ratio'),
      flexBasis: globalThis.__ankhorageScraperAuthoredValue(element, index, 'flex-basis'),
      flexDirection: globalThis.__ankhorageScraperAuthoredValue(element, index, 'flex-direction'),
      flexGrow: globalThis.__ankhorageScraperAuthoredValue(element, index, 'flex-grow'),
      flexShrink: globalThis.__ankhorageScraperAuthoredValue(element, index, 'flex-shrink'),
      flexWrap: globalThis.__ankhorageScraperAuthoredValue(element, index, 'flex-wrap'),
      gap: globalThis.__ankhorageScraperAuthoredValue(element, index, 'gap'),
      gridTemplateColumns: globalThis.__ankhorageScraperAuthoredValue(
        element,
        index,
        'grid-template-columns',
      ),
      height: globalThis.__ankhorageScraperAuthoredValue(element, index, 'height'),
      justifyContent: globalThis.__ankhorageScraperAuthoredValue(element, index, 'justify-content'),
      maxWidth: globalThis.__ankhorageScraperAuthoredValue(element, index, 'max-width'),
      minWidth: globalThis.__ankhorageScraperAuthoredValue(element, index, 'min-width'),
      objectFit: globalThis.__ankhorageScraperAuthoredValue(element, index, 'object-fit'),
      objectPosition: globalThis.__ankhorageScraperAuthoredValue(element, index, 'object-position'),
      width: globalThis.__ankhorageScraperAuthoredValue(element, index, 'width'),
    },
  });
};
