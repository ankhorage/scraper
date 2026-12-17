import type {
  AuthoredProperty,
  BrowserAuthoredDeclaration,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperReadAuthoredDeclarations: (
    style: CSSStyleDeclaration,
  ) => BrowserAuthoredDeclaration[];
}

/*** Install the reader that lists the tracked declarations a CSS declaration block states. */
export const installBrowserAuthoredDeclarations = (): void => {
  /** Tracked longhand paired with shorthands that can state it where no expandable longhand exists. */
  const tracked: readonly (readonly [AuthoredProperty, readonly string[]])[] = [
    ['aspect-ratio', []],
    ['background-color', ['background']],
    ['color-scheme', []],
    ['flex-basis', ['flex']],
    ['flex-grow', ['flex']],
    ['flex-shrink', ['flex']],
    ['gap', ['column-gap', 'row-gap']],
    ['grid-template-columns', ['grid', 'grid-template']],
    ['height', []],
    ['max-width', []],
    ['min-width', []],
    ['object-fit', []],
    ['object-position', []],
    ['width', []],
  ];
  const priority = (style: CSSStyleDeclaration, name: string): boolean =>
    style.getPropertyPriority(name) === 'important';
  globalThis.__ankhorageScraperReadAuthoredDeclarations = (style) =>
    tracked.flatMap(([property, shorthands]): BrowserAuthoredDeclaration[] => {
      const value = style.getPropertyValue(property).trim();
      if (value !== '') return [{ important: priority(style, property), property, value }];
      const shorthand = shorthands.find((name) => style.getPropertyValue(name).trim() !== '');
      return shorthand === undefined
        ? []
        : [{ important: priority(style, shorthand), property, value: null }];
    });
};
