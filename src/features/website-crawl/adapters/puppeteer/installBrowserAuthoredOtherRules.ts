import type {
  BrowserAuthoredContext,
  BrowserAuthoredEntry,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperWalkOtherRule: (
    rule: CSSRule,
    context: BrowserAuthoredContext,
  ) => BrowserAuthoredEntry[];
}

/*** Install walking of rules that are neither style, layer, nor import rules. */
export const installBrowserAuthoredOtherRules = (): void => {
  globalThis.__ankhorageScraperWalkOtherRule = (rule, context) => {
    // Registered custom properties carry syntax and inheritance that references do not model.
    if ('CSSPropertyRule' in globalThis && rule instanceof CSSPropertyRule) {
      return [{ kind: 'registered', name: rule.name }];
    }
    // Container queries, @scope, @starting-style and other grouping rules are undecidable here.
    return rule instanceof CSSGroupingRule
      ? globalThis.__ankhorageScraperWalkConditionRule(rule, context)
      : [];
  };
};
