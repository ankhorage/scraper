import type {
  BrowserAuthoredCandidate,
  BrowserAuthoredIndex,
  BrowserAuthoredResolution,
  CascadeProperty,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperResolveAuthored: (
    element: Element,
    index: BrowserAuthoredIndex,
    property: CascadeProperty,
  ) => BrowserAuthoredResolution;
}

/*** Install cascade resolution: importance, layers, inline style, specificity, then source order. */
export const installBrowserAuthoredResolution = (): void => {
  /** Positive when `left` wins over `right` in the cascade. */
  const compare = (
    layerCount: number,
    left: BrowserAuthoredCandidate,
    right: BrowserAuthoredCandidate,
  ): number => {
    const layerRank = (candidate: BrowserAuthoredCandidate): number => {
      if (!candidate.layerResolvable) return Number.POSITIVE_INFINITY;
      if (candidate.layer === null) return candidate.important ? 0 : layerCount;
      return candidate.important ? layerCount - candidate.layer : candidate.layer;
    };
    return (
      Number(left.important) - Number(right.important) ||
      layerRank(left) - layerRank(right) ||
      Number(left.inline) - Number(right.inline) ||
      left.specificity - right.specificity ||
      left.order - right.order ||
      left.declarationOrder - right.declarationOrder
    );
  };
  globalThis.__ankhorageScraperResolveAuthored = (element, index, property) => {
    const candidates = globalThis.__ankhorageScraperAuthoredCandidates(element, index, property);
    const winner = candidates
      .filter((candidate) => candidate.determinate)
      .reduce<BrowserAuthoredCandidate | null>(
        (best, next) => (best === null || compare(index.layerCount, next, best) > 0 ? next : best),
        null,
      );
    // A declaration that might apply and would outrank the winner makes the outcome undecidable.
    const contested = candidates.some(
      (candidate) =>
        !candidate.determinate &&
        (winner === null || compare(index.layerCount, candidate, winner) > 0),
    );
    // Hidden cross-origin rules could outrank any winner, except inline !important, or declare more.
    const hidden = index.hasInaccessibleSheet && !(winner?.inline === true && winner.important);
    if (contested || hidden || winner?.value === null) return { kind: 'unknown' };
    if (!winner) return { kind: 'none' };
    const condition = winner.conditions.length === 0 ? null : winner.conditions.join(' ');
    return {
      ...(winner.borderPart === undefined ? {} : { borderPart: winner.borderPart }),
      condition,
      kind: 'value',
      value: winner.value,
    };
  };
};
