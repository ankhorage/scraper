import type { WebsiteBackgroundOrigin } from '@ankhorage/contracts/website';

import type { BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredBackground: (
    element: Element,
    index: BrowserAuthoredIndex,
  ) => WebsiteBackgroundOrigin;
}

/*** Install per-node background origin classification that never infers origin from computed color. */
export const installBrowserAuthoredBackground = (): void => {
  const unknown = { kind: 'unknown' } as const;
  const keyword = /^(inherit|initial|revert|revert-layer|unset)$/i;
  const transparent = /^(transparent|rgba?\(\s*0[\s,]+0[\s,]+0[\s,/]+0(\.0+)?\s*\))$/i;
  const reference = (value: string): string => {
    const custom = /^var\(\s*(--[^\s),]+)\s*(,[^)]*)?\)$/i.exec(value)?.[1];
    return custom ?? value;
  };
  globalThis.__ankhorageScraperAuthoredBackground = (element, index) => {
    const resolution = globalThis.__ankhorageScraperResolveAuthored(
      element,
      index,
      'background-color',
    );
    // Without an authored color a painted image still fills the node, so no color origin is claimed.
    const unpainted = getComputedStyle(element).backgroundImage === 'none';
    if (resolution.kind === 'unknown' || element.hasAttribute('bgcolor')) return unknown;
    if (resolution.kind === 'none') return unpainted ? { kind: 'transparent' } : unknown;
    const value = resolution.value.trim();
    if (/^initial$/i.test(value)) return unpainted ? { kind: 'transparent' } : unknown;
    if (transparent.test(value)) return { kind: 'transparent' };
    if (keyword.test(value)) return unknown;
    return /\b(var|light-dark|env)\(/i.test(value)
      ? {
          declaration: globalThis.__ankhorageScraperAuthoredValue(
            element,
            index,
            'background-color',
          ),
          kind: 'theme',
          reference: reference(value),
        }
      : { kind: 'explicit', value };
  };
};
