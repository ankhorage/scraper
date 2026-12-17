import type {
  BrowserAuthoredContext,
  BrowserAuthoredEntry,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperWalkLayerRule: (
    rule: CSSLayerBlockRule | CSSLayerStatementRule,
    context: BrowserAuthoredContext,
  ) => BrowserAuthoredEntry[];
}

/*** Install cascade-layer walking; only top-level named layers have a decidable order. */
export const installBrowserAuthoredLayers = (): void => {
  const block = (
    rule: CSSLayerBlockRule,
    context: BrowserAuthoredContext,
  ): BrowserAuthoredEntry[] => {
    const top = context.layer === null;
    const declared: BrowserAuthoredEntry[] =
      top && rule.name !== '' ? [{ kind: 'layer', name: rule.name }] : [];
    return [
      ...declared,
      ...globalThis.__ankhorageScraperWalkRules(rule.cssRules, {
        ...context,
        layer: top ? rule.name : context.layer,
        layerResolvable: context.layerResolvable && top && rule.name !== '',
      }),
    ];
  };
  globalThis.__ankhorageScraperWalkLayerRule = (rule, context) => {
    if (rule instanceof CSSLayerBlockRule) return block(rule, context);
    return context.layer === null
      ? rule.nameList.map((name) => ({ kind: 'layer', name: name.split('.')[0] ?? name }))
      : [];
  };
};
