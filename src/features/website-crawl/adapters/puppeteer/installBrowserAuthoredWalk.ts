import type {
  BrowserAuthoredContext,
  BrowserAuthoredEntry,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperWalkRules: (
    rules: CSSRuleList,
    context: BrowserAuthoredContext,
  ) => BrowserAuthoredEntry[];
  var __ankhorageScraperWalkSheet: (
    sheet: CSSStyleSheet,
    context: BrowserAuthoredContext,
  ) => BrowserAuthoredEntry[];
}

/*** Install the stylesheet walker that dispatches each rule kind to its owning reader. */
export const installBrowserAuthoredWalk = (): void => {
  const sheetApplies = (sheet: CSSStyleSheet): boolean | null => {
    if (sheet.media.mediaText === '') return true;
    try {
      return matchMedia(sheet.media.mediaText).matches;
    } catch {
      return null;
    }
  };
  const walkSheet = (sheet: CSSStyleSheet, context: BrowserAuthoredContext) => {
    const applies = sheetApplies(sheet);
    if (sheet.disabled || applies === false) return [];
    try {
      const inherited = context.applies === null || applies === null ? null : context.applies;
      return globalThis.__ankhorageScraperWalkRules(sheet.cssRules, {
        ...context,
        applies: inherited,
      });
    } catch {
      return [{ href: sheet.href, kind: 'inaccessible' } as const];
    }
  };
  const walkImport = (rule: CSSImportRule, context: BrowserAuthoredContext) => {
    const { layerName } = rule as CSSImportRule & { layerName?: null | string };
    return rule.styleSheet
      ? walkSheet(rule.styleSheet, {
          ...context,
          layer: (layerName === '' ? null : layerName) ?? context.layer,
          layerResolvable: context.layerResolvable && layerName !== '',
        })
      : [{ href: null, kind: 'inaccessible' } as const];
  };
  const walkRule = (rule: CSSRule, context: BrowserAuthoredContext): BrowserAuthoredEntry[] => {
    if (rule instanceof CSSImportRule) return walkImport(rule, context);
    if (rule instanceof CSSStyleRule)
      return globalThis.__ankhorageScraperWalkStyleRule(rule, context);
    if (rule instanceof CSSLayerBlockRule || rule instanceof CSSLayerStatementRule) {
      return globalThis.__ankhorageScraperWalkLayerRule(rule, context);
    }
    if ('CSSNestedDeclarations' in globalThis && rule instanceof CSSNestedDeclarations) {
      return globalThis.__ankhorageScraperWalkNestedDeclarations(rule as CSSStyleRule, context);
    }
    // Container queries, @scope, @starting-style and other grouping rules are undecidable here.
    return rule instanceof CSSGroupingRule
      ? globalThis.__ankhorageScraperWalkConditionRule(rule, context)
      : [];
  };
  globalThis.__ankhorageScraperWalkSheet = walkSheet;
  globalThis.__ankhorageScraperWalkRules = (rules, context) =>
    [...rules].flatMap((rule) => walkRule(rule, context));
};
