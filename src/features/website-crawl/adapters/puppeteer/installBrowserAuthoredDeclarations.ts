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
    'align-items aspect-ratio background-color border-color border-style border-width border-top-color border-top-style border-top-width border-right-color border-right-style border-right-width border-bottom-color border-bottom-style border-bottom-width border-left-color border-left-style border-left-width border-block-start-color border-block-start-style border-block-start-width border-block-end-color border-block-end-style border-block-end-width border-inline-start-color border-inline-start-style border-inline-start-width border-inline-end-color border-inline-end-style border-inline-end-width color color-scheme flex-basis flex-direction flex-grow flex-shrink flex-wrap gap grid-template-columns height justify-content margin-top margin-right margin-bottom margin-left margin-block-start margin-block-end margin-inline-start margin-inline-end max-width min-width object-fit object-position text-decoration width'
      .split(' ')
      .map((property) => property as AuthoredProperty);
  const priority = (style: CSSStyleDeclaration, name: string): boolean =>
    style.getPropertyPriority(name) === 'important';
  /** Every custom property the block declares, verbatim, so `var()` references can be resolved. */
  const custom = (style: CSSStyleDeclaration): BrowserAuthoredDeclaration[] =>
    [...style]
      .filter((name): name is CustomPropertyName => name.startsWith('--'))
      .map((property) => ({
        important: priority(style, property),
        order: [...style].indexOf(property),
        property,
        value: style.getPropertyValue(property).trim(),
      }));
  globalThis.__ankhorageScraperReadAuthoredDeclarations = (style) => [
    ...tracked.flatMap((property): BrowserAuthoredDeclaration[] => {
      const value = style.getPropertyValue(property).trim();
      if (value !== '') {
        return [
          {
            important: priority(style, property),
            order: [...style].indexOf(property),
            property,
            value,
          },
        ];
      }
      const border = globalThis.__ankhorageScraperReadAuthoredBorderDeclaration(style, property);
      if (border !== null) return [border];
      return globalThis.__ankhorageScraperReadAuthoredShorthandDeclaration(style, property);
    }),
    ...custom(style),
  ];
};
