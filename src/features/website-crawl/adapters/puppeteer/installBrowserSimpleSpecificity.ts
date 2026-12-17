import type { SelectorSpecificity } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperSimpleSpecificity: (selector: string) => SelectorSpecificity;
}

/*** Install specificity counting for selectors without functional pseudo-classes. */
export const installBrowserSimpleSpecificity = (): void => {
  const name = '[-\\w\\u0080-\\uffff]+';
  const count = (text: string, pattern: string): number =>
    text.match(new RegExp(pattern, 'g'))?.length ?? 0;
  globalThis.__ankhorageScraperSimpleSpecificity = (selector) => {
    const attributes = count(selector, '\\[[^\\]]*\\]');
    const bare = selector.replace(/\[[^\]]*\]/g, '');
    const pseudos = [...bare.matchAll(/(::?)([-\w]+)/g)];
    const elementPseudos = pseudos.filter(
      ([, colons, pseudo]) =>
        colons === '::' || ['after', 'before', 'first-letter', 'first-line'].includes(pseudo ?? ''),
    ).length;
    const types = count(
      bare.replace(new RegExp(`[#.]${name}|::?[-\\w]+`, 'g'), ' '),
      '[a-zA-Z_][-\\w]*',
    );
    const classes = count(bare, `\\.${name}`) + attributes + pseudos.length - elementPseudos;
    return count(bare, `#${name}`) * 1_000_000 + classes * 1_000 + elementPseudos + types;
  };
};
