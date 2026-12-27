import type { WebsiteForegroundOrigin } from '@ankhorage/contracts/website';

import type { BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredForeground: (
    element: Element,
    index: BrowserAuthoredIndex,
  ) => WebsiteForegroundOrigin;
}

/*** Install per-node foreground origin classification that never infers origin from computed color. */
export const installBrowserAuthoredForeground = (): void => {
  const unknown = { kind: 'unknown' } as const;
  // These keywords and functions are declarations whose color comes from somewhere else.
  const indirect = /^(inherit|initial|revert|revert-layer|unset)$|\b(currentcolor|attr\()/i;
  /** Sources of a local color that the cascade index does not read: HTML hints and shadow styles. */
  const uninspected = (element: Element): boolean =>
    element.hasAttribute('color') ||
    (element === document.body && element.hasAttribute('text')) ||
    element.shadowRoot !== null ||
    element.assignedSlot !== null ||
    element.getRootNode() instanceof ShadowRoot;
  globalThis.__ankhorageScraperAuthoredForeground = (element, index) => {
    const resolution = globalThis.__ankhorageScraperResolveAuthored(element, index, 'color');
    if (resolution.kind === 'unknown') return unknown;
    if (resolution.kind === 'none')
      return uninspected(element)
        ? unknown
        : {
            kind: 'inherited',
            scheme: globalThis.__ankhorageScraperSchemeDependence(element, index, 'color'),
          };
    const value = resolution.value.trim();
    if (indirect.test(value)) return unknown;
    const origin = globalThis.__ankhorageScraperAuthoredThemeOrigin(
      element,
      index,
      'color',
      value,
    ) ?? { kind: 'explicit', value };
    return {
      ...origin,
      scheme: globalThis.__ankhorageScraperSchemeDependence(element, index, 'color'),
    };
  };
};
