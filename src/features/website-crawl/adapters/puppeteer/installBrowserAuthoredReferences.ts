import type { WebsiteAuthoredValue } from '@ankhorage/contracts/website';

import type {
  BrowserAuthoredIndex,
  BrowserAuthoredResolution,
  BrowserCustomPropertyOutcome,
  CustomPropertyName,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperSubstituteReferences: (
    element: Element,
    index: BrowserAuthoredIndex,
    text: string,
    depth: number,
  ) => BrowserCustomPropertyOutcome;
  var __ankhorageScraperAuthoredWithReferences: (
    element: Element,
    index: BrowserAuthoredIndex,
    resolution: Extract<BrowserAuthoredResolution, { kind: 'value' }>,
    /** True when the property takes one token, such as a flex longhand taken from a shorthand. */
    single: boolean,
  ) => WebsiteAuthoredValue;
}

/*** Install substitution of `var()` references through the authored custom-property cascade. */
export const installBrowserAuthoredReferences = (): void => {
  const unknown = { kind: 'unknown' } as const;
  const maxDepth = 32;
  /** One `var()` reference: the property's value, else its fallback; never a fallback when unreadable. */
  const reference = (
    element: Element,
    index: BrowserAuthoredIndex,
    inner: string,
    depth: number,
  ): BrowserCustomPropertyOutcome => {
    const comma = inner.indexOf(',');
    const name = (comma === -1 ? inner : inner.slice(0, comma)).trim();
    if (!name.startsWith('--')) return unknown;
    const outcome = globalThis.__ankhorageScraperCustomProperty(
      element,
      index,
      name as CustomPropertyName,
      depth + 1,
    );
    if (outcome.kind !== 'invalid') return outcome;
    const fallback = inner.slice(comma + 1);
    return comma === -1
      ? unknown
      : globalThis.__ankhorageScraperSubstituteReferences(element, index, fallback, depth + 1);
  };
  globalThis.__ankhorageScraperSubstituteReferences = (element, index, text, depth) => {
    const found = globalThis.__ankhorageScraperFindReference(text);
    if (depth > maxDepth || found === undefined) return unknown;
    if (found === null) return { conditions: [], kind: 'value', value: text };
    const head: BrowserCustomPropertyOutcome = { conditions: [], kind: 'value', value: found.head };
    const value = globalThis.__ankhorageScraperJoinOutcomes(
      head,
      reference(element, index, found.inner, depth),
    );
    const tail = globalThis.__ankhorageScraperSubstituteReferences(
      element,
      index,
      found.tail,
      depth + 1,
    );
    return globalThis.__ankhorageScraperJoinOutcomes(value, tail);
  };
};
