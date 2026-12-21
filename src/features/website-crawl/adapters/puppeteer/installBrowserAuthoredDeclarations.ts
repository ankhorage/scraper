import type {
  AuthoredProperty,
  BrowserAuthoredDeclaration,
  CustomPropertyName,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperReadAuthoredDeclarations: (
    style: CSSStyleDeclaration,
  ) => BrowserAuthoredDeclaration[];
}

/*** Install the reader that lists the tracked declarations a CSS declaration block states. */
export const installBrowserAuthoredDeclarations = (): void => {
  /** Tracked longhands paired with shorthands that can state them where no longhand exists. */
  const tracked =
    'align-items aspect-ratio background-color border-color border-style border-width border-top-color border-top-style border-top-width border-right-color border-right-style border-right-width border-bottom-color border-bottom-style border-bottom-width border-left-color border-left-style border-left-width color-scheme flex-basis flex-direction flex-grow flex-shrink flex-wrap gap grid-template-columns height justify-content max-width min-width object-fit object-position text-decoration width'
      .split(' ')
      .map((property) => property as AuthoredProperty);
  const shorthands = new Map<AuthoredProperty, readonly string[]>([
    ['background-color', ['background']],
    ['border-color', ['border']],
    ['border-style', ['border']],
    ['border-width', ['border']],
    // prettier-ignore
    ...(['top', 'right', 'bottom', 'left'] as const).flatMap((side) => [['color', 'style', 'width'] as const].flatMap(([part]) => [[`border-${side}-${part}` as AuthoredProperty, [`border-${side}`, 'border']] as const])),
    ['flex-basis', ['flex']],
    ['flex-grow', ['flex']],
    ['flex-shrink', ['flex']],
    ['gap', ['column-gap', 'row-gap']],
    ['grid-template-columns', ['grid', 'grid-template']],
  ]);
  const priority = (style: CSSStyleDeclaration, name: string): boolean =>
    style.getPropertyPriority(name) === 'important';
  /** Every custom property the block declares, verbatim, so `var()` references can be resolved. */
  const custom = (style: CSSStyleDeclaration): BrowserAuthoredDeclaration[] =>
    [...style]
      .filter((name): name is CustomPropertyName => name.startsWith('--'))
      .map((property) => ({
        important: priority(style, property),
        property,
        value: style.getPropertyValue(property).trim(),
      }));
  const flexOrder = ['flex-grow', 'flex-shrink', 'flex-basis'];
  const flexToken = (style: CSSStyleDeclaration, property: string): null | string => {
    const text = style.getPropertyValue('flex').trim();
    const tokens = /var\(/i.test(text) ? globalThis.__ankhorageScraperTopLevelTokens(text) : [];
    return tokens.length === 3 ? (tokens.at(flexOrder.indexOf(property)) ?? null) : null;
  };
  globalThis.__ankhorageScraperReadAuthoredDeclarations = (style) => [
    ...tracked.flatMap((property): BrowserAuthoredDeclaration[] => {
      const value = style.getPropertyValue(property).trim();
      if (value !== '') return [{ important: priority(style, property), property, value }];
      const shorthand = shorthands
        .get(property)
        ?.find((name) => style.getPropertyValue(name).trim() !== '');
      if (shorthand === undefined) return [];
      const token = shorthand === 'flex' ? flexToken(style, property) : null;
      return [{ important: priority(style, shorthand), property, value: token }];
    }),
    ...custom(style),
  ];
};
