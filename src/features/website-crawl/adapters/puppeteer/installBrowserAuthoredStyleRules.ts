import type {
  BrowserAuthoredContext,
  BrowserAuthoredEntry,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperWalkStyleRule: (
    rule: CSSStyleRule,
    context: BrowserAuthoredContext,
  ) => BrowserAuthoredEntry[];
  var __ankhorageScraperWalkNestedDeclarations: (
    rule: CSSStyleRule,
    context: BrowserAuthoredContext,
  ) => BrowserAuthoredEntry[];
}

/*** Install style-rule walking that resolves CSS nesting into absolute selectors. */
export const installBrowserAuthoredStyleRules = (): void => {
  /** Make a nested selector absolute so it matches without relying on CSS nesting support. */
  const absolute = (parent: null | string, selector: string): string =>
    parent === null
      ? selector
      : globalThis
          .__ankhorageScraperSplitSelectorList(selector)
          .map((part) =>
            part.includes('&') ? part.replaceAll('&', `:is(${parent})`) : `:is(${parent}) ${part}`,
          )
          .join(', ');
  const entries = (
    selector: string,
    style: CSSStyleDeclaration,
    context: BrowserAuthoredContext,
  ): BrowserAuthoredEntry[] => {
    const declarations = globalThis.__ankhorageScraperReadAuthoredDeclarations(style);
    const parts = globalThis.__ankhorageScraperSplitSelectorList(selector).map((part) => ({
      selector: part,
      specificity: globalThis.__ankhorageScraperSelectorSpecificity(part),
    }));
    const { applies, conditions, layer: layerName, layerResolvable } = context;
    return declarations.length === 0
      ? []
      : [
          {
            kind: 'rule',
            rule: { applies, conditions, declarations, layerName, layerResolvable, parts },
          },
        ];
  };
  globalThis.__ankhorageScraperWalkStyleRule = (rule, context) => {
    const selector = absolute(context.parentSelector, rule.selectorText);
    return [
      ...entries(selector, rule.style, context),
      ...globalThis.__ankhorageScraperWalkRules(rule.cssRules, {
        ...context,
        parentSelector: selector,
      }),
    ];
  };
  globalThis.__ankhorageScraperWalkNestedDeclarations = (rule, context) =>
    context.parentSelector === null ? [] : entries(context.parentSelector, rule.style, context);
};
