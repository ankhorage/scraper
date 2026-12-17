import type { SelectorSpecificity } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperSelectorSpecificity: (selector: string) => SelectorSpecificity;
}

/*** Install CSS selector specificity including functional pseudo-classes in the browser context. */
export const installBrowserSelectorSpecificity = (): void => {
  const maxOfList = (list: string): number =>
    Math.max(0, ...globalThis.__ankhorageScraperSplitSelectorList(list).map(specificity));
  const functional = (colons: string, name: string, args: string): number => {
    if (colons === '::') return 1 + (name === 'slotted' ? maxOfList(args) : 0);
    if (name === 'where') return 0;
    if (['-moz-any', '-webkit-any', 'has', 'is', 'matches', 'not'].includes(name)) {
      return maxOfList(args);
    }
    const ofIndex = args.search(/\sof\s/);
    if (['nth-child', 'nth-last-child'].includes(name) && ofIndex !== -1) {
      return 1_000 + maxOfList(args.slice(ofIndex + 4));
    }
    return name === 'host' || name === 'host-context' ? 1_000 + maxOfList(args) : 1_000;
  };
  /** Index of the parenthesis closing the group whose content starts at `start`. */
  const closing = (selector: string, start: number): number => {
    const depths = [...selector.slice(start)].reduce<number[]>(
      (result, character) => [
        ...result,
        (result.at(-1) ?? 0) + (character === '(' ? 1 : 0) - (character === ')' ? 1 : 0),
      ],
      [],
    );
    const offset = depths.findIndex((depth) => depth < 0);
    return offset === -1 ? selector.length : start + offset;
  };
  const specificity = (selector: string): number => {
    const cleaned = selector.replace(/\\./g, 'x').replace(/"[^"]*"|'[^']*'/g, '""');
    const open = /(::?)([-\w]+)\(/.exec(cleaned);
    if (!open) return globalThis.__ankhorageScraperSimpleSpecificity(cleaned);
    const start = open.index + open[0].length;
    const end = closing(cleaned, start);
    const own = functional(
      open[1] ?? ':',
      (open[2] ?? '').toLowerCase(),
      cleaned.slice(start, end),
    );
    return own + specificity(`${cleaned.slice(0, open.index)} ${cleaned.slice(end + 1)}`);
  };
  globalThis.__ankhorageScraperSelectorSpecificity = specificity;
};
