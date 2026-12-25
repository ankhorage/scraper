import type {
  AuthoredProperty,
  BrowserAuthoredDeclaration,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperReadAuthoredShorthandDeclaration: (
    style: CSSStyleDeclaration,
    property: AuthoredProperty,
  ) => BrowserAuthoredDeclaration[];
}

/*** Install non-border shorthand expansion metadata for tracked authored properties. */
export const installBrowserAuthoredShorthandDeclaration = (): void => {
  const shorthands = new Map<AuthoredProperty, readonly string[]>([
    ['background-color', ['background']],
    ['flex-basis', ['flex']],
    ['flex-grow', ['flex']],
    ['flex-shrink', ['flex']],
    ['gap', ['column-gap', 'row-gap']],
    ['grid-template-columns', ['grid', 'grid-template']],
    ['margin-bottom', ['margin']],
    ['margin-left', ['margin']],
    ['margin-right', ['margin']],
    ['margin-top', ['margin']],
  ]);
  const flexToken = (style: CSSStyleDeclaration, property: AuthoredProperty): null | string => {
    const tokens = /var\(/i.test(style.getPropertyValue('flex'))
      ? globalThis.__ankhorageScraperTopLevelTokens(style.getPropertyValue('flex').trim())
      : [];
    return tokens.length === 3
      ? (tokens.at(['flex-grow', 'flex-shrink', 'flex-basis'].indexOf(property)) ?? null)
      : null;
  };
  globalThis.__ankhorageScraperReadAuthoredShorthandDeclaration = (style, property) => {
    const shorthand = shorthands
      .get(property)
      ?.find((name) => style.getPropertyValue(name).trim() !== '');
    if (shorthand === undefined) return [];
    return [
      {
        important: style.getPropertyPriority(shorthand) === 'important',
        order: [...style].indexOf(shorthand),
        property,
        value: shorthand === 'flex' ? flexToken(style, property) : null,
      },
    ];
  };
};
