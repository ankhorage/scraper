import type { BrowserCustomPropertyOutcome } from '../../../../types/browserAuthored.js';

/** A `var()` reference located in text, with the text before and after it. */
interface BrowserReferenceMatch {
  readonly head: string;
  /** Everything between the parentheses: the property name and an optional fallback. */
  readonly inner: string;
  readonly tail: string;
}

declare global {
  var __ankhorageScraperFindReference: (text: string) => BrowserReferenceMatch | null | undefined;
  var __ankhorageScraperJoinOutcomes: (
    left: BrowserCustomPropertyOutcome,
    right: BrowserCustomPropertyOutcome,
  ) => BrowserCustomPropertyOutcome;
  var __ankhorageScraperTopLevelTokens: (text: string) => string[];
  var __ankhorageScraperUniqueConditions: (conditions: readonly string[]) => string[];
}

/*** Install locating of `var()` references in text and joining of substituted outcomes. */
export const installBrowserAuthoredReferenceText = (): void => {
  const unique = (conditions: readonly string[]): string[] =>
    conditions.filter((condition, position) => conditions.indexOf(condition) === position);
  /** Position of the parenthesis that closes the one opening at `open`; -1 when unbalanced. */
  const closing = (text: string, open: number): number =>
    [...text.slice(open).matchAll(/[()]/g)].reduce<{ depth: number; end: number }>(
      (state, match) => {
        if (state.end !== -1) return state;
        const depth = state.depth + (match[0] === '(' ? 1 : -1);
        return depth === 0 ? { depth, end: open + match.index } : { depth, end: -1 };
      },
      { depth: 0, end: -1 },
    ).end;
  globalThis.__ankhorageScraperUniqueConditions = unique;
  /** Whitespace-separated tokens outside parentheses, so functions such as `calc()` stay whole. */
  globalThis.__ankhorageScraperTopLevelTokens = (text) =>
    [...text.trim()]
      .reduce<{ depth: number; parts: string[] }>(
        (state, char) => {
          const depth = state.depth + (char === '(' ? 1 : char === ')' ? -1 : 0);
          const current = state.parts.at(-1) ?? '';
          if (depth !== 0 || !/\s/.test(char)) {
            return { depth, parts: [...state.parts.slice(0, -1), current + char] };
          }
          return { depth, parts: current === '' ? state.parts : [...state.parts, ''] };
        },
        { depth: 0, parts: [''] },
      )
      .parts.filter((part) => part !== '');
  /** Null when the text holds no reference; undefined when its parentheses are unbalanced. */
  globalThis.__ankhorageScraperFindReference = (text) => {
    const match = /var\(/i.exec(text);
    if (!match) return null;
    const open = match.index + 3;
    const close = closing(text, open);
    return close === -1
      ? undefined
      : {
          head: text.slice(0, match.index),
          inner: text.slice(open + 1, close),
          tail: text.slice(close + 1),
        };
  };
  globalThis.__ankhorageScraperJoinOutcomes = (left, right) =>
    left.kind === 'value' && right.kind === 'value'
      ? {
          conditions: unique([...left.conditions, ...right.conditions]),
          kind: 'value',
          value: left.value + right.value,
        }
      : { kind: 'unknown' };
};
