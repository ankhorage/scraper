import type { DynamicElementSnapshot } from './public.js';

/** The resource caps of one viewport's dynamic capture. */
export interface DynamicCaptureBudget {
  readonly overallMs: number;
  readonly perTargetMs: number;
  readonly quietMs: number;
  readonly targetLimit: number;
}

/** One discovered animation candidate. */
export interface DynamicCandidate {
  readonly priority: number;
  readonly sourceRef: string;
  readonly top: number;
}

/** A browser snapshot beside the state used to classify observable animation. */
export interface CapturedDynamicSnapshot {
  readonly relevantState: string;
  readonly snapshot: DynamicElementSnapshot;
}

/** One captured member across activation. */
export interface CapturedDynamicMember {
  readonly initial: CapturedDynamicSnapshot;
  readonly settled: CapturedDynamicSnapshot;
  readonly sourceRef: string;
  readonly triggered: CapturedDynamicSnapshot;
}

/** The observed stability of one candidate. */
export interface DynamicSettlingResult {
  readonly changed: boolean;
  readonly quiet: boolean;
  readonly timedOut: boolean;
}
