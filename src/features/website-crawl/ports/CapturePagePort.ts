import type {
  BreakpointEvidence,
  BreakpointProbe,
  CrawlTimingOptions,
  CrawlViewport,
  DynamicCaptureOptions,
  PageObservation,
} from '../../../types/public.js';

export interface CapturePageInput {
  readonly maxBytes: number;
  readonly origin: string;
  readonly timeoutMs: number;
  readonly url: string;
  readonly viewport: CrawlViewport;
  readonly dynamicCapture?: DynamicCaptureOptions;
  readonly timing?: CrawlTimingOptions;
  readonly isNavigationAllowedAsync: (url: string) => Promise<boolean>;
}

export interface ResolvePageInput {
  readonly maxBytes: number;
  readonly origin: string;
  readonly timeoutMs: number;
  readonly url: string;
  readonly viewport: CrawlViewport;
  readonly isNavigationAllowedAsync: (url: string) => Promise<boolean>;
}

export interface CapturePagePort {
  readonly capturePageAsync: (input: CapturePageInput) => Promise<PageObservation>;
  readonly closeAsync: () => Promise<void>;
  readonly discoverBreakpointsAsync?: (input: {
    readonly maxBytes: number;
    readonly origin: string;
    readonly timeoutMs: number;
    readonly url: string;
    readonly isNavigationAllowedAsync: (url: string) => Promise<boolean>;
  }) => Promise<readonly BreakpointEvidence[]>;
  readonly probeResponsiveAsync?: (input: {
    readonly conditions: readonly string[];
    readonly maxBytes: number;
    readonly origin: string;
    readonly timeoutMs: number;
    readonly url: string;
    readonly widths: readonly number[];
    readonly isNavigationAllowedAsync: (url: string) => Promise<boolean>;
  }) => Promise<readonly BreakpointProbe[]>;
  /** Resolve a browser navigation without collecting CSSOM, probe, or full-page evidence. */
  readonly resolvePageAsync?: (input: ResolvePageInput) => Promise<{ readonly url: string }>;
}
