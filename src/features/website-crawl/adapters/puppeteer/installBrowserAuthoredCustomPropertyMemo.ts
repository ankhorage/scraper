import type {
  BrowserAuthoredIndex,
  BrowserCustomPropertyOutcome,
} from '../../../../types/browserAuthored.js';

/*** Install memoization of custom-property outcomes per cascade snapshot and element. */
export const installBrowserAuthoredCustomPropertyMemo = (): void => {
  const unknown = { kind: 'unknown' } as const;
  /** Outcomes per index, element, and name; an index is a fixed snapshot of the cascade. */
  const memo = new WeakMap<
    BrowserAuthoredIndex,
    WeakMap<Element, Map<string, BrowserCustomPropertyOutcome>>
  >();
  /** Memoized per element; a cycle revisits an unfinished entry, which stays unknown. */
  globalThis.__ankhorageScraperCustomProperty = (element, index, name, depth) => {
    const perElement =
      memo.get(index) ?? new WeakMap<Element, Map<string, BrowserCustomPropertyOutcome>>();
    memo.set(index, perElement);
    const outcomes = perElement.get(element) ?? new Map<string, BrowserCustomPropertyOutcome>();
    perElement.set(element, outcomes);
    const known = outcomes.get(name);
    if (known) return known;
    outcomes.set(name, unknown);
    const outcome = globalThis.__ankhorageScraperEvaluateCustomProperty(
      element,
      index,
      name,
      depth,
    );
    outcomes.set(name, outcome);
    return outcome;
  };
};
