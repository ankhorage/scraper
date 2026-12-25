import type { CascadeProperty } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperBorderPropertiesCompete: (
    element: Element,
    target: CascadeProperty,
    declared: CascadeProperty,
  ) => boolean;
}

/*** Install comparison of border longhands that address the same physical component. */
export const installBrowserAuthoredBorderCompetition = (): void => {
  const part = (property: CascadeProperty): null | string =>
    /-(color|style|width)$/u.exec(property)?.[1] ?? null;
  globalThis.__ankhorageScraperBorderPropertiesCompete = (element, target, declared) => {
    if (target === declared) return true;
    // Physical and logical margins resolve to sides exactly as border widths do.
    const asBorder = (property: CascadeProperty): CascadeProperty =>
      property.replace(/^margin-(.+)$/u, 'border-$1-width') as CascadeProperty;
    if (target.startsWith('margin-') !== declared.startsWith('margin-')) return false;
    if (target.startsWith('margin-')) {
      const side = globalThis.__ankhorageScraperPhysicalBorderSide(element, asBorder(target));
      return (
        side !== null &&
        side === globalThis.__ankhorageScraperPhysicalBorderSide(element, asBorder(declared))
      );
    }
    const targetPart = part(target);
    const declaredPart = part(declared);
    if (targetPart === null || targetPart !== declaredPart) return false;
    const targetSide = globalThis.__ankhorageScraperPhysicalBorderSide(element, target);
    return (
      targetSide !== null &&
      targetSide === globalThis.__ankhorageScraperPhysicalBorderSide(element, declared)
    );
  };
};
