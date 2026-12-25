import type {
  WebsiteAuthoredBorder,
  WebsiteAuthoredColor,
  WebsiteAuthoredDivider,
} from '@ankhorage/contracts/website';

import type { AuthoredProperty, BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredDivider: (
    element: Element,
    index: BrowserAuthoredIndex,
  ) => WebsiteAuthoredDivider;
}

/*** Install authored divider extraction, keeping each resolved physical border side. */
export const installBrowserAuthoredDivider = (): void => {
  /** An authored divider color carries its own verdict; unknown declarations have none. */
  const color = (
    element: Element,
    index: BrowserAuthoredIndex,
    property: AuthoredProperty,
  ): WebsiteAuthoredColor => {
    const value = globalThis.__ankhorageScraperAuthoredValue(element, index, property);
    return value.status === 'authored'
      ? {
          ...value,
          scheme: globalThis.__ankhorageScraperSchemeDependence(element, index, property),
        }
      : value;
  };
  // prettier-ignore
  const borderSide = (element: Element, index: BrowserAuthoredIndex, side: 'bottom' | 'left' | 'right' | 'top'): WebsiteAuthoredBorder => ({ color: color(element, index, `border-${side}-color`), style: globalThis.__ankhorageScraperAuthoredValue(element, index, `border-${side}-style`), width: globalThis.__ankhorageScraperAuthoredValue(element, index, `border-${side}-width`) });
  // prettier-ignore
  const isAuthoredBorder = (border: WebsiteAuthoredBorder): boolean => [border.color, border.style, border.width].some(({ status }) => status === 'authored');
  /** Retain each resolved physical border side without deriving it from a rendered rectangle. */
  globalThis.__ankhorageScraperAuthoredDivider = (element, index) => {
    // prettier-ignore
    const sideEntries = (['top', 'right', 'bottom', 'left'] as const).flatMap((side) => { const border = borderSide(element, index, side); return isAuthoredBorder(border) ? [[side, border] as const] : []; });
    return {
      color: color(element, index, 'border-color'),
      style: globalThis.__ankhorageScraperAuthoredValue(element, index, 'border-style'),
      width: globalThis.__ankhorageScraperAuthoredValue(element, index, 'border-width'),
      ...(sideEntries.length === 0 ? {} : { sides: Object.fromEntries(sideEntries) }),
    };
  };
};
