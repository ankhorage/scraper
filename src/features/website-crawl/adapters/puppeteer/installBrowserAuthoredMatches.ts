import type {
  BrowserAuthoredIndex,
  BrowserAuthoredMatch,
  BrowserAuthoredRule,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredMatches: (
    element: Element,
    index: BrowserAuthoredIndex,
  ) => readonly BrowserAuthoredMatch[];
  var __ankhorageScraperMatchAuthoredInBulk: (
    rules: readonly BrowserAuthoredRule[],
  ) => WeakMap<Element, readonly BrowserAuthoredMatch[]>;
}

/*** Install selector matching of authored rules for one element or for a whole-document sweep. */
export const installBrowserAuthoredMatches = (): void => {
  const matches = (element: Element, selector: string): boolean => {
    try {
      return element.matches(selector);
    } catch {
      return false;
    }
  };
  const find = (selector: string): readonly Element[] => {
    try {
      return [...document.querySelectorAll(selector)];
    } catch {
      return [];
    }
  };
  globalThis.__ankhorageScraperAuthoredMatches = (element, index) =>
    index.matches
      ? (index.matches.get(element) ?? [])
      : index.rules.flatMap((rule, ruleIndex) =>
          rule.applies === false
            ? []
            : rule.parts
                .filter((part) => matches(element, part.selector))
                .map(({ specificity }) => ({ ruleIndex, specificity })),
        );
  /** One selector query per rule alternative keeps bulk matching proportional to rules. */
  globalThis.__ankhorageScraperMatchAuthoredInBulk = (rules) => {
    const bulk = new WeakMap<Element, readonly BrowserAuthoredMatch[]>();
    rules.forEach((rule, ruleIndex) => {
      if (rule.applies === false) return;
      rule.parts.forEach((part) =>
        find(part.selector).forEach((element) =>
          bulk.set(element, [
            ...(bulk.get(element) ?? []),
            { ruleIndex, specificity: part.specificity },
          ]),
        ),
      );
    });
    return bulk;
  };
};
