import type { ElementObservation } from '../../../../types/public.js';

/*** Extract the immutable default DOM state before dynamic viewport activation can mutate it. */
export const extractDefaultElements = (
  fontAssetReferences: Readonly<Record<string, string>>,
): readonly ElementObservation[] => {
  globalThis.__ankhorageScraperFontAssetReferences = fontAssetReferences;
  // One bulk index per sweep keeps rule matching proportional to rules rather than elements.
  const authoredIndex = globalThis.__ankhorageScraperBuildAuthoredIndex(true);
  return [...document.querySelectorAll('body *')].map((element) =>
    globalThis.__ankhorageScraperExtractElement(element, authoredIndex),
  );
};
