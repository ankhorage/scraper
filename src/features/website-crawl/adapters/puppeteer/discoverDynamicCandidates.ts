import type { DynamicCandidate } from '../../../../types/dynamicCapture.js';

/*** Locate candidates without coupling the adapter to site-specific selectors. */
export const discoverDynamicCandidates = (limit: number): readonly DynamicCandidate[] => {
  const parentSelector = 'progress,[role=progressbar],[aria-valuenow]';
  const candidates = [...document.querySelectorAll('body *')]
    .filter((element) => !element.parentElement?.closest(parentSelector))
    .flatMap((element): DynamicCandidate[] => {
      const style = getComputedStyle(element);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        element.getBoundingClientRect().height <= 0
      ) {
        return [];
      }
      const className = element.getAttribute('class') ?? '';
      const hasPseudoElement = ['::before', '::after'].some((pseudo) => {
        const pseudoStyle = getComputedStyle(element, pseudo);
        return pseudoStyle.content !== 'none' && pseudoStyle.display !== 'none';
      });
      const priority = element.matches('progress, [role="progressbar"], [aria-valuenow]')
        ? 0
        : element
              .getAttributeNames()
              .some((name) => /^(data-(progress|count|value)|aria-valuenow|value)$/i.test(name))
          ? 1
          : /(?:progress|counter|reveal|animate|motion|fill|bar)/i.test(className)
            ? 2
            : style.animationName !== 'none' || hasPseudoElement
              ? 3
              : null;
      return priority === null
        ? []
        : [
            {
              priority,
              sourceRef: globalThis.__ankhorageScraperElementPath(element),
              top: element.getBoundingClientRect().top + scrollY,
            },
          ];
    });
  return [...new Map(candidates.map((candidate) => [candidate.sourceRef, candidate])).values()]
    .sort(
      (left, right) =>
        left.priority - right.priority ||
        Math.abs(left.top - scrollY) - Math.abs(right.top - scrollY) ||
        left.sourceRef.localeCompare(right.sourceRef),
    )
    .slice(0, limit);
};
