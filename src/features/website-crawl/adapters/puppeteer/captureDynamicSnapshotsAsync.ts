import type { Page } from 'puppeteer';

import type { CapturedDynamicSnapshot } from '../../../../types/dynamicCapture.js';

/*** Capture browser targets together with the state used to classify observable animation. */
export const captureDynamicSnapshotsAsync = async (
  page: Page,
  sourceRefs: readonly string[],
): Promise<readonly CapturedDynamicSnapshot[]> =>
  page.evaluate(snapshotDynamicElements, sourceRefs);

/*** Serialize browser-local animation evidence without representing pseudo-elements as DOM nodes. */
const snapshotDynamicElements = (sourceRefs: readonly string[]): CapturedDynamicSnapshot[] => {
  // As in the default sweep, one bulk index keeps a group's rule matching proportional to its rules.
  const authoredIndex = globalThis.__ankhorageScraperBuildAuthoredIndex(sourceRefs.length > 1);
  return sourceRefs.map((sourceRef) => {
    const element = globalThis.__ankhorageScraperFindElement(sourceRef);
    if (!element) throw new Error('Dynamic candidate disappeared before it could be captured.');
    return {
      relevantState: globalThis.__ankhorageScraperReadRelevantState(element),
      snapshot: {
        animationEvidence: globalThis.__ankhorageScraperExtractAnimationEvidence(element),
        capturedAt: new Date().toISOString(),
        element: globalThis.__ankhorageScraperExtractElement(element, authoredIndex),
      },
    };
  });
};
