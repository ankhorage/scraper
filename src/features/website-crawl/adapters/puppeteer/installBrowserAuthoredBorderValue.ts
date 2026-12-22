import type { WebsiteAuthoredValue } from '@ankhorage/contracts/website';

import type {
  BrowserAuthoredIndex,
  BrowserAuthoredResolution,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredBorderValue: (
    element: Element,
    index: BrowserAuthoredIndex,
    resolution: Extract<BrowserAuthoredResolution, { readonly kind: 'value' }>,
  ) => WebsiteAuthoredValue;
}

/*** Install safe variable-border shorthand expansion through the browser's CSS parser. */
export const installBrowserAuthoredBorderValue = (): void => {
  const component = (part: 'color' | 'style' | 'width', value: string): null | string => {
    const { style } = document.createElement('div');
    style.setProperty('border', value);
    return style.getPropertyValue(`border-top-${part}`).trim() || null;
  };
  globalThis.__ankhorageScraperAuthoredBorderValue = (element, index, resolution) => {
    const base = {
      condition: resolution.condition,
      status: 'authored',
      value: resolution.value,
    } as const;
    try {
      const outcome = globalThis.__ankhorageScraperSubstituteReferences(
        element,
        index,
        resolution.value,
        0,
      );
      const value = outcome.kind === 'value' ? outcome.value.trim() : '';
      const resolved =
        value === '' || resolution.borderPart === undefined
          ? null
          : component(resolution.borderPart, value);
      if (
        outcome.kind !== 'value' ||
        resolved === null ||
        ['inherit', 'initial', 'revert', 'revert-layer', 'unset'].includes(value.toLowerCase())
      ) {
        return { ...base, resolved: { status: 'unknown' } };
      }
      const own = resolution.condition === null ? [] : [resolution.condition];
      const conditions = globalThis.__ankhorageScraperUniqueConditions([
        ...own,
        ...outcome.conditions,
      ]);
      return {
        ...base,
        resolved: {
          condition: conditions.length === 0 ? null : conditions.join(' '),
          status: 'resolved',
          value: resolved,
        },
      };
    } catch {
      return { ...base, resolved: { status: 'unknown' } };
    }
  };
};
