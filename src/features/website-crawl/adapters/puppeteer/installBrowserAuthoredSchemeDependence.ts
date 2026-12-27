import type { WebsiteSchemeDependence } from '@ankhorage/contracts/website';

import type { AuthoredProperty, BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperSchemeDependence: (
    element: Element,
    index: BrowserAuthoredIndex,
    property: AuthoredProperty,
  ) => WebsiteSchemeDependence;
}

/*** Install the color-scheme verdict of one authored color; a class or attribute name proves nothing. */
export const installBrowserAuthoredSchemeDependence = (): void => {
  const unproven = (
    reason: 'redefinition' | 'uninspectable' | 'unresolved',
    observed?: { readonly context: 'computed'; readonly dark: string; readonly light: string },
  ): WebsiteSchemeDependence => ({
    reason,
    status: 'unproven',
    ...(observed === undefined ? {} : { observed }),
  });
  const systemColor =
    /light-dark\(|(?<![-\w])(accentcolor|accentcolortext|activetext|buttonborder|buttonface|buttontext|canvas|canvastext|field|fieldtext|graytext|highlight|highlighttext|linktext|mark|marktext|selecteditem|selecteditemtext|visitedtext)(?![-\w])/i;
  const shadowed = (element: Element): boolean =>
    element.shadowRoot !== null ||
    element.assignedSlot !== null ||
    element.getRootNode() instanceof ShadowRoot;
  globalThis.__ankhorageScraperSchemeDependence = (element, index, property) => {
    const colors = globalThis.__ankhorageScraperSchemeColors(element, property);
    const emulated = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const current = globalThis.__ankhorageScraperCurrentColor(element, property);
    // A color that moved since both readings were taken belongs to another rendered state.
    if (
      colors === null ||
      globalThis.__ankhorageScraperIsAnimatedColor(element, property) ||
      (emulated === 'dark' ? colors.dark : colors.light) !== current
    ) {
      return unproven('unresolved');
    }
    const observed = { context: 'computed' as const, dark: colors.dark, light: colors.light };
    if (shadowed(element) || index.hasInaccessibleSheet) return unproven('uninspectable', observed);
    if (colors.dark !== colors.light) return { observed, status: 'dependent' };
    const winner = globalThis.__ankhorageScraperResolveAuthored(element, index, property);
    if (winner.kind !== 'value') return unproven('unresolved', observed);
    const chain = globalThis.__ankhorageScraperSchemeChain(element, index, winner.value);
    if (chain.failure !== null) return unproven(chain.failure, observed);
    const differs = (name: `--${string}`, value: null | string): boolean =>
      globalThis
        .__ankhorageScraperDeclaredValues(index, name)
        .some((declared) => declared !== value);
    // A switched `color-scheme` changes scheme-aware values without touching their declaration.
    const switchable =
      chain.texts.some((text) => systemColor.test(text)) &&
      globalThis.__ankhorageScraperIsSchemeSwitchable(index, getComputedStyle(element).colorScheme);
    const redefined =
      switchable ||
      chain.links.some((link) => differs(link.name, link.value)) ||
      globalThis.__ankhorageScraperIsRedefined(element, index, property, winner.value);
    return redefined ? unproven('redefinition', observed) : { observed, status: 'invariant' };
  };
};
