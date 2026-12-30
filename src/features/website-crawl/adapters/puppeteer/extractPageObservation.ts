import type { WebsiteMobileNavigationEvidence } from '@ankhorage/contracts/website';

import type {
  DynamicElementEvidence,
  ElementObservation,
  PageObservation,
} from '../../../../types/public.js';

interface BrowserExtractionInput {
  readonly dynamicElements: readonly DynamicElementEvidence[];
  readonly elements: readonly ElementObservation[];
  readonly mobileNavigation: readonly WebsiteMobileNavigationEvidence[];
  readonly statusCode: number;
  readonly viewport: { readonly height: number; readonly id: string; readonly width: number };
}

/*** Combine browser facts already captured at their owning observation stages into one page result. */
export const extractPageObservation = (input: BrowserExtractionInput): PageObservation => {
  const fontAssets = globalThis.__ankhorageScraperReadFontAssetUrls();
  return {
    assets: [
      ...new Set(
        [...document.querySelectorAll('img, video, audio, source, use[href], use[xlink\\:href]')]
          .map(
            (node) =>
              node.getAttribute('src') ??
              node.getAttribute('href') ??
              node.getAttribute('xlink:href'),
          )
          .filter((source): source is string => source !== null)
          .map((source) => new URL(source, location.href).href)
          .concat(fontAssets),
      ),
    ].sort(),
    dynamicElements: input.dynamicElements,
    elements: input.elements,
    mobileNavigation: input.mobileNavigation,
    fontAssets,
    links: [...document.querySelectorAll('a[href]')]
      .map((node) => node.getAttribute('href'))
      .filter((href): href is string => href !== null)
      .map((href) => new URL(href, location.href).href)
      .sort(),
    statusCode: input.statusCode,
    title: document.title,
    url: location.href,
    viewport: input.viewport,
  };
};
