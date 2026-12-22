import type {
  AuthoredProperty,
  BrowserAuthoredDeclaration,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperReadAuthoredBorderDeclaration: (
    style: CSSStyleDeclaration,
    property: AuthoredProperty,
  ) => BrowserAuthoredDeclaration | null;
}

/*** Install border-shorthand expansion metadata for tracked physical and logical longhands. */
export const installBrowserAuthoredBorderDeclarations = (): void => {
  const shorthandNames = new Map<AuthoredProperty, readonly string[]>([
    ['border-color', ['border']],
    ['border-style', ['border']],
    ['border-width', ['border']],
    // prettier-ignore
    ...(['top', 'right', 'bottom', 'left'] as const).flatMap((side) => [['color', 'style', 'width'] as const].flatMap(([part]) => [[`border-${side}-${part}` as AuthoredProperty, [`border-${side}`, 'border']] as const])),
    // prettier-ignore
    ...(['block-start', 'block-end', 'inline-start', 'inline-end'] as const).flatMap((side) => [['color', 'style', 'width'] as const].flatMap(([part]) => [[`border-${side}-${part}` as AuthoredProperty, [`border-${side}`]] as const])),
  ]);
  const part = (property: AuthoredProperty): 'color' | 'style' | 'width' | undefined =>
    /^border-(?:block-(?:end|start)|bottom|inline-(?:end|start)|left|right|top)-(color|style|width)$/u.exec(
      property,
    )?.[1] as 'color' | 'style' | 'width' | undefined;
  globalThis.__ankhorageScraperReadAuthoredBorderDeclaration = (style, property) => {
    const shorthand = shorthandNames
      .get(property)
      ?.find((name) => style.getPropertyValue(name).trim() !== '');
    const borderPart = part(property);
    if (shorthand === undefined || borderPart === undefined) return null;
    const value = style.getPropertyValue(shorthand).trim();
    return {
      borderPart,
      important: style.getPropertyPriority(shorthand) === 'important',
      order: [...style].indexOf(shorthand),
      property,
      value,
    };
  };
};
