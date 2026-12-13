import type {
  BreakpointEvidence,
  BreakpointProbe,
  CrawlTimingOptions,
  CrawlViewport,
  DynamicCaptureOptions,
  PageObservation,
} from '../../../types/public.js';

export interface CapturePageInput {
  readonly dynamicCapture?: DynamicCaptureOptions;
  readonly isNavigationAllowedAsync: (url: string) => Promise<boolean>;
  readonly maxBytes: number;
  readonly origin: string;
  readonly timeoutMs: number;
  readonly timing?: CrawlTimingOptions;
  readonly url: string;
  readonly viewport: CrawlViewport;
}

export interface ResolvePageInput {
  readonly isNavigationAllowedAsync: (url: string) => Promise<boolean>;
  readonly maxBytes: number;
  readonly origin: string;
  readonly timeoutMs: number;
  readonly url: string;
  readonly viewport: CrawlViewport;
}

export interface CapturePagePort {
  readonly capturePageAsync: (input: CapturePageInput) => Promise<PageObservation>;
  /** Resolve a browser navigation without collecting CSSOM, probe, or full-page evidence. */
  readonly resolvePageAsync?: (input: ResolvePageInput) => Promise<{ readonly url: string }>;
  readonly discoverBreakpointsAsync?: (input: {
    readonly isNavigationAllowedAsync: (url: string) => Promise<boolean>;
    readonly maxBytes: number;
    readonly origin: string;
    readonly timeoutMs: number;
    readonly url: string;
  }) => Promise<readonly BreakpointEvidence[]>;
  readonly probeResponsiveAsync?: (input: {
    readonly conditions: readonly string[];
    readonly isNavigationAllowedAsync: (url: string) => Promise<boolean>;
    readonly maxBytes: number;
    readonly origin: string;
    readonly timeoutMs: number;
    readonly url: string;
    readonly widths: readonly number[];
  }) => Promise<readonly BreakpointProbe[]>;
  readonly closeAsync: () => Promise<void>;
}
