import type { WebsiteAuthoredValue } from '@ankhorage/contracts/website';

import type {
  BrowserAuthoredIndex,
  BrowserAuthoredResolution,
} from '../../../../types/browserAuthored.js';

/*** Install composition of an authored value with its substituted form, when it has references. */
export const installBrowserAuthoredResolvedValue = (): void => {
  const wideKeywords = ['inherit', 'initial', 'revert', 'revert-layer', 'unset'];
  globalThis.__ankhorageScraperAuthoredWithReferences = (
    element: Element,
    index: BrowserAuthoredIndex,
    resolution: Extract<BrowserAuthoredResolution, { kind: 'value' }>,
    single: boolean,
  ): WebsiteAuthoredValue => {
    const base = {
      condition: resolution.condition,
      status: 'authored',
      value: resolution.value,
    } as const;
    if (!/var\(/i.test(resolution.value)) return base;
    try {
      const outcome = globalThis.__ankhorageScraperSubstituteReferences(
        element,
        index,
        resolution.value,
        0,
      );
      const value = outcome.kind === 'value' ? outcome.value.trim() : '';
      const multiple = single && globalThis.__ankhorageScraperTopLevelTokens(value).length > 1;
      if (
        outcome.kind !== 'value' ||
        value === '' ||
        multiple ||
        wideKeywords.includes(value.toLowerCase())
      ) {
        return { ...base, resolved: { status: 'unknown' } };
      }
      const own = resolution.condition === null ? [] : [resolution.condition];
      const conditions = globalThis.__ankhorageScraperUniqueConditions([
        ...own,
        ...outcome.conditions,
      ]);
      const condition = conditions.length === 0 ? null : conditions.join(' ');
      return { ...base, resolved: { condition, status: 'resolved', value } };
    } catch {
      return { ...base, resolved: { status: 'unknown' } };
    }
  };
};
