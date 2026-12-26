import type {
  CapturedDynamicMember,
  DynamicSettlingResult,
} from '../../../../types/dynamicCapture.js';
import type { DynamicElementEvidence } from '../../../../types/public.js';

/***
 * Classify settling evidence without fabricating a value from an unchanged initial geometry. The first
 * member is the candidate itself. A descendant is also verified by the candidate's change, while its
 * own change says nothing about the candidate.
 */
export const toDynamicEvidence = (
  members: readonly CapturedDynamicMember[],
  settling: DynamicSettlingResult,
): readonly DynamicElementEvidence[] => {
  const element = members[0]?.settled.snapshot.element;
  const explicitZero =
    element?.attributes['aria-valuenow'] === '0' ||
    (element?.tagName === 'progress' && element.attributes.value === '0');
  const candidateChanged = settling.changed || members.slice(0, 1).some(hasChanged);
  return members.map((member) => {
    const verified = explicitZero || candidateChanged || hasChanged(member);
    return {
      initial: member.initial.snapshot,
      outcome: verified && settling.quiet ? 'settled' : 'incomplete',
      reason:
        verified && settling.quiet
          ? null
          : settling.timedOut
            ? 'The activated element did not become stable within its bounded capture budget.'
            : 'Activation produced no observable change and no explicit semantic zero value.',
      settled: verified && settling.quiet ? member.settled.snapshot : null,
      sourceRef: member.sourceRef,
      triggered: member.triggered.snapshot,
    };
  });
};

/*** Compare one target's own animation state across its three captures. */
const hasChanged = ({ initial, settled, triggered }: CapturedDynamicMember): boolean =>
  initial.relevantState !== triggered.relevantState ||
  triggered.relevantState !== settled.relevantState;
