import type {
  BrowserAuthoredContext,
  BrowserAuthoredEntry,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperWalkConditionRule: (
    rule: CSSGroupingRule,
    context: BrowserAuthoredContext,
  ) => BrowserAuthoredEntry[];
}

/*** Install walking of conditional group rules such as media, supports, and container queries. */
export const installBrowserAuthoredConditions = (): void => {
  const evaluate = (check: () => boolean): boolean | null => {
    try {
      return check();
    } catch {
      return null;
    }
  };
  /** Decide now what can be decided; container queries and other group rules stay undecided. */
  const describe = (rule: CSSGroupingRule): readonly [boolean | null, string] => {
    if (rule instanceof CSSMediaRule) {
      const text = rule.media.mediaText;
      return [evaluate(() => matchMedia(text).matches), `@media ${text}`];
    }
    if (rule instanceof CSSSupportsRule) {
      return [evaluate(() => CSS.supports(rule.conditionText)), `@supports ${rule.conditionText}`];
    }
    const text = (rule as CSSGroupingRule & { conditionText?: string }).conditionText ?? '';
    return [null, `@${rule.constructor.name} ${text}`.trim()];
  };
  globalThis.__ankhorageScraperWalkConditionRule = (rule, context) => {
    const [applies, condition] = describe(rule);
    const text = rule instanceof CSSMediaRule ? rule.media.mediaText : '';
    const scheme = /prefers-color-scheme:\s*(dark|light)/.exec(text)?.[1];
    const entries: BrowserAuthoredEntry[] =
      scheme === 'dark' || scheme === 'light' ? [{ kind: 'scheme', scheme }] : [];
    const decided = context.applies === false || applies === false ? false : null;
    return [
      ...entries,
      ...globalThis.__ankhorageScraperWalkRules(rule.cssRules, {
        ...context,
        applies: decided ?? (context.applies === null || applies === null ? null : true),
        conditions: [...context.conditions, condition],
      }),
    ];
  };
};
