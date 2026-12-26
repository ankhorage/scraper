import type { Page } from 'puppeteer';

import type {
  CapturedDynamicMember,
  CapturedDynamicSnapshot,
  DynamicCandidate,
  DynamicCaptureBudget,
  DynamicSettlingResult,
} from '../../../../types/dynamicCapture.js';
import type { CrawlTimingOptions, DynamicElementEvidence } from '../../../../types/public.js';
import { measureCrawlPhaseAsync } from '../../utils/measureCrawlPhaseAsync.js';

import { captureDynamicSnapshotsAsync } from './captureDynamicSnapshotsAsync.js';
import { toDynamicEvidence } from './toDynamicEvidence.js';

/*** Retain initial, activated, and defensibly settled snapshots for one group of candidates. */
export const captureDynamicGroupEvidenceAsync = async (
  page: Page,
  group: readonly DynamicCandidate[],
  budget: DynamicCaptureBudget,
  startedAt: number,
  timing: CrawlTimingOptions | undefined,
  viewportId: string,
): Promise<readonly DynamicElementEvidence[]> => {
  const memberRefs = await page.evaluate(readMemberRefs, group);
  const sourceRefs = memberRefs.flat();
  const initial = await captureDynamicSnapshotsAsync(page, sourceRefs);
  for (const { sourceRef } of group) {
    await measureCrawlPhaseAsync(
      timing,
      'dynamic-activation',
      () => page.evaluate(activateViewport, sourceRef),
      viewportId,
    );
  }
  const triggered = await captureDynamicSnapshotsAsync(page, sourceRefs);
  const remainingMs = budget.overallMs - (Date.now() - startedAt);
  const timeoutMs = Math.max(0, Math.min(remainingMs, budget.perTargetMs));
  const settlings = await measureCrawlPhaseAsync(
    timing,
    'dynamic-settling',
    () =>
      Promise.all(
        group.map(({ sourceRef }) =>
          page.evaluate(waitForSettling, { quietMs: budget.quietMs, sourceRef, timeoutMs }),
        ),
      ),
    viewportId,
  );
  const settled = await captureDynamicSnapshotsAsync(page, sourceRefs);
  const members = toMembers(sourceRefs, initial, triggered, settled);
  return memberRefs.flatMap((refs, index) =>
    toDynamicEvidence(
      members.filter(({ sourceRef }) => refs.includes(sourceRef)),
      settlings.at(index) ?? { changed: false, quiet: false, timedOut: true },
    ),
  );
};

/***
 * List each candidate before its bounded descendants. Only a semantic progressbar carries members: its
 * fill and label move with it, so their settled boxes are evidence too.
 */
const readMemberRefs = (group: readonly DynamicCandidate[]): string[][] =>
  group.map(({ priority, sourceRef }) => {
    const element = priority === 0 ? globalThis.__ankhorageScraperFindElement(sourceRef) : null;
    const descendants = element ? [...element.querySelectorAll('*')].slice(0, 8) : [];
    return [
      sourceRef,
      ...descendants.map((member) => globalThis.__ankhorageScraperElementPath(member)),
    ];
  });

/*** Join the three capture sweeps back into one record per target. */
const toMembers = (
  sourceRefs: readonly string[],
  initial: readonly CapturedDynamicSnapshot[],
  triggered: readonly CapturedDynamicSnapshot[],
  settled: readonly CapturedDynamicSnapshot[],
): readonly CapturedDynamicMember[] =>
  sourceRefs.flatMap((sourceRef, index) => {
    const before = initial.at(index);
    const during = triggered.at(index);
    const after = settled.at(index);
    return before && during && after
      ? [{ initial: before, settled: after, sourceRef, triggered: during }]
      : [];
  });

/*** Trigger native viewport observers without invoking synthetic application events. */
const activateViewport = async (sourceRef: string): Promise<void> => {
  const element = globalThis.__ankhorageScraperFindElement(sourceRef);
  if (!element) throw new Error('Dynamic candidate disappeared before activation.');
  element.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
};

/*** Determine local stability with deterministic observer cleanup on both quiet and timeout paths. */
const waitForSettling = async ({
  quietMs,
  sourceRef,
  timeoutMs,
}: {
  readonly quietMs: number;
  readonly sourceRef: string;
  readonly timeoutMs: number;
}): Promise<DynamicSettlingResult> => {
  const element = globalThis.__ankhorageScraperFindElement(sourceRef);
  if (!element) return { changed: false, quiet: false, timedOut: false };
  const startedAt = performance.now();
  let changed = false;
  let lastChangeAt = startedAt;
  let previous = globalThis.__ankhorageScraperReadRelevantState(element);
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => undefined);
    observer.observe(element, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    const sample = () => {
      const now = performance.now();
      const current = globalThis.__ankhorageScraperReadRelevantState(element);
      const running = element
        .getAnimations({ subtree: true })
        .some(({ playState }) => playState === 'running');
      if (current !== previous) {
        changed = true;
        previous = current;
        lastChangeAt = now;
      }
      const quiet = !running && now - lastChangeAt >= quietMs;
      const timedOut = now - startedAt >= timeoutMs;
      if (quiet || timedOut) {
        observer.disconnect();
        return resolve({ changed, quiet, timedOut });
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
};
