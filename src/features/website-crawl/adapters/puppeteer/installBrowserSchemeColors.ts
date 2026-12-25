import type { AuthoredProperty } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperCurrentColor: (element: Element, property: AuthoredProperty) => string;
  var __ankhorageScraperReadSchemeColors: (scheme: 'dark' | 'light') => void;
  var __ankhorageScraperSchemeColors: (
    element: Element,
    property: AuthoredProperty,
  ) => null | { readonly dark: string; readonly light: string };
  var __ankhorageScraperSettleColors: () => void;
}

/*** Install reading of resolved colors, which the browser itself computes for each preferred scheme. */
export const installBrowserSchemeColors = (): void => {
  const properties: readonly AuthoredProperty[] = [
    'background-color',
    'border-color',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'color',
  ];
  const snapshots = new Map<string, WeakMap<Element, ReadonlyMap<AuthoredProperty, string>>>();
  /** A running transition would report its start value instead of the value the scheme declares. */
  globalThis.__ankhorageScraperSettleColors = () => {
    getComputedStyle(document.documentElement).getPropertyValue('color');
    document.getAnimations().forEach((animation) => {
      if ('CSSTransition' in globalThis && animation instanceof CSSTransition) animation.finish();
    });
  };
  const read = (style: CSSStyleDeclaration, property: AuthoredProperty): string =>
    property === 'border-color'
      ? ['top', 'right', 'bottom', 'left']
          .map((side) => style.getPropertyValue(`border-${side}-color`))
          .join(' ')
      : style.getPropertyValue(property);
  globalThis.__ankhorageScraperCurrentColor = (element, property) =>
    read(getComputedStyle(element), property);
  globalThis.__ankhorageScraperReadSchemeColors = (scheme) => {
    globalThis.__ankhorageScraperSettleColors();
    const colors = new WeakMap<Element, ReadonlyMap<AuthoredProperty, string>>();
    document.querySelectorAll('*').forEach((element) => {
      const style = getComputedStyle(element);
      colors.set(element, new Map(properties.map((name) => [name, read(style, name)])));
    });
    snapshots.set(scheme, colors);
  };
  globalThis.__ankhorageScraperSchemeColors = (element, property) => {
    const dark = snapshots.get('dark')?.get(element)?.get(property);
    const light = snapshots.get('light')?.get(element)?.get(property);
    return dark === undefined || light === undefined ? null : { dark, light };
  };
};
