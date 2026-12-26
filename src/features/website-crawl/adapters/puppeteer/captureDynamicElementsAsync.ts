import type { Page } from 'puppeteer';

import type { DynamicCandidate, DynamicCaptureBudget } from '../../../../types/dynamicCapture.js';
import type {
  CrawlTimingOptions,
  DynamicCaptureOptions,
  DynamicElementEvidence,
} from '../../../../types/public.js';

import { captureDynamicGroupEvidenceAsync } from './captureDynamicGroupEvidenceAsync.js';
import { discoverDynamicCandidates } from './discoverDynamicCandidates.js';

const defaultBudget: DynamicCaptureBudget = {
  overallMs: 4_000,
  perTargetMs: 1_200,
  quietMs: 120,
  targetLimit: 24,
};

/*** Capture bounded viewport-activation evidence without treating a timeout as a settled value. */
export const captureDynamicElementsAsync = async (
  page: Page,
  timeoutMs: number,
  configured: DynamicCaptureOptions | undefined,
  timing: CrawlTimingOptions | undefined,
  viewportId: string,
): Promise<readonly DynamicElementEvidence[]> => {
  const budget = toCaptureBudget(timeoutMs, configured);
  const startedAt = Date.now();
  const initialScroll = await page.evaluate(readScrollPosition);
  try {
    const candidates = await page.evaluate(discoverDynamicCandidates, budget.targetLimit);
    const evidence: DynamicElementEvidence[] = [];
    for (const group of toCaptureGroups(candidates)) {
      if (Date.now() - startedAt >= budget.overallMs) break;
      evidence.push(
        ...(await captureDynamicGroupEvidenceAsync(
          page,
          group,
          budget,
          startedAt,
          timing,
          viewportId,
        )),
      );
    }
    return evidence;
  } finally {
    await page.evaluate(restoreScrollPosition, initialScroll);
  }
};

/*** Read the scroll origin so dynamic capture leaves the rendered page layout where it found it. */
const readScrollPosition = (): { readonly x: number; readonly y: number } => ({
  x: scrollX,
  y: scrollY,
});

/*** Restore the page origin after successful, timed-out, or failed candidate sampling. */
const restoreScrollPosition = ({ x, y }: { readonly x: number; readonly y: number }): void => {
  scrollTo(x, y);
};

/*** Fit dynamic work inside the caller's navigation budget while retaining explicit resource caps. */
const toCaptureBudget = (
  timeoutMs: number,
  configured: DynamicCaptureOptions | undefined,
): DynamicCaptureBudget => {
  const availableMs = Math.max(1, assertPositiveFiniteInteger(timeoutMs, 'timeoutMs') - 250);
  const overallMs = Math.min(
    assertPositiveFiniteInteger(
      configured?.overallTimeoutMs ?? defaultBudget.overallMs,
      'dynamicCapture.overallTimeoutMs',
    ),
    defaultBudget.overallMs,
    availableMs,
  );
  const perTargetMs = Math.min(
    assertPositiveFiniteInteger(
      configured?.perTargetTimeoutMs ?? defaultBudget.perTargetMs,
      'dynamicCapture.perTargetTimeoutMs',
    ),
    defaultBudget.perTargetMs,
    overallMs,
  );
  return {
    overallMs,
    perTargetMs,
    quietMs: Math.min(
      assertPositiveFiniteInteger(
        configured?.stabilityWindowMs ?? defaultBudget.quietMs,
        'dynamicCapture.stabilityWindowMs',
      ),
      defaultBudget.quietMs,
      perTargetMs,
    ),
    targetLimit: Math.min(
      assertPositiveFiniteInteger(
        configured?.maxCandidates ?? defaultBudget.targetLimit,
        'dynamicCapture.maxCandidates',
      ),
      defaultBudget.targetLimit,
    ),
  };
};

/*** Reject invalid public resource limits before they can weaken bounded browser capture. */
const assertPositiveFiniteInteger = (value: number, name: string): number => {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite integer.`);
  }
  return value;
};

/***
 * Capture semantic progressbars together: each takes a transition of its own, which would exhaust the
 * overall budget one target at a time. Every other candidate keeps its own isolated capture.
 */
const toCaptureGroups = (
  candidates: readonly DynamicCandidate[],
): readonly (readonly DynamicCandidate[])[] => {
  const progressbars = candidates.filter(({ priority }) => priority === 0);
  return [
    ...(progressbars.length > 0 ? [progressbars] : []),
    ...candidates.filter(({ priority }) => priority !== 0).map((candidate) => [candidate]),
  ];
};
