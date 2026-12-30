export interface CrawlViewport {
  readonly height: number;
  readonly id: string;
  readonly width: number;
}

export interface CrawlOptions {
  readonly url: string;
  /** Bounded browser sampling policy for viewport-triggered dynamic elements. */
  readonly dynamicCapture?: DynamicCaptureOptions;
  readonly maxBytesPerPage?: number;
  readonly maxDepth?: number;
  readonly maxPages?: number;
  readonly navigationTimeoutMs?: number;
  /** Optional, data-minimizing crawl phase measurements delivered as they complete. */
  readonly timing?: CrawlTimingOptions;
  readonly viewports?: readonly CrawlViewport[];
}

/** One bounded duration produced by the crawler without retaining page or URL data. */
export interface CrawlTimingPhase {
  readonly durationMs: number;
  readonly outcome: 'completed' | 'failed';
  readonly phase:
    | 'browser-cleanup'
    | 'browser-start'
    | 'complete'
    | 'dom-extraction'
    | 'dynamic-activation'
    | 'dynamic-settling'
    | 'error'
    | 'navigation'
    | 'robots'
    | 'viewport';
  readonly reason?: 'aborted' | 'error' | 'timeout';
  readonly viewportId?: string;
}

/** Opt in to bounded phase timings without retaining an unbounded crawl event history. */
export interface CrawlTimingOptions {
  readonly onPhase: (phase: CrawlTimingPhase) => void;
}

/** Resource limits for viewport activation and adaptive dynamic-element settling. */
export interface DynamicCaptureOptions {
  readonly maxCandidates?: number;
  readonly overallTimeoutMs?: number;
  readonly perTargetTimeoutMs?: number;
  readonly stabilityWindowMs?: number;
}

/** Raw responsive evidence retained by the scraper outside the portable observation document. */
export interface BreakpointEvidence {
  readonly condition: string;
  readonly kind: 'container' | 'diagnostic' | 'viewport';
  readonly source: string;
  /** Canonical page URL whose CSSOM produced this evidence. */
  readonly sourceUrl: string;
}

/** A bounded browser probe of responsive facts, retained separately from full observations. */
export interface BreakpointProbe {
  readonly conditionMatches: readonly string[];
  readonly hasHorizontalOverflow: boolean;
  readonly layout: readonly string[];
  readonly navigation: readonly string[];
  readonly width: number;
}

/** Explain one full viewport measurement selected from verified responsive probes. */
export interface BreakpointMeasurement {
  readonly reason: string;
  readonly width: number;
}

/** Explain a candidate responsive state that was deliberately not fully measured. */
export interface BreakpointOmission {
  readonly reason: string;
  readonly width: number;
}

/** Per-page automatic-breakpoint provenance and bounded-coverage status. */
export interface BreakpointCoverage {
  readonly evidence: readonly BreakpointEvidence[];
  readonly measurements: readonly BreakpointMeasurement[];
  readonly omissions: readonly BreakpointOmission[];
  readonly probes: readonly BreakpointProbe[];
  readonly sourceUrl: string;
  readonly uncertainty: readonly string[];
}

import type {
  WebsiteAnimationEvidence,
  WebsiteAuthoredStyle,
  WebsiteAuthoredValue,
  WebsiteComputedCss,
  WebsiteFontGlyphObservation,
  WebsiteMobileNavigationEvidence,
  WebsiteObservationDocument,
  WebsiteRecognitionDocument,
} from '@ankhorage/contracts/website';

export type CssObservation = WebsiteComputedCss;

/** One direct browser text node with its exact parent childNodes position and local text offsets. */
export interface DirectTextRunObservation {
  readonly domChildIndex: number;
  readonly end: number;
  readonly start: number;
  readonly text: string;
}

export interface ElementObservation {
  readonly attributes: Readonly<Record<string, string>>;
  /** Source-authored layout, background origin, and color-scheme evidence; never derived from rects. */
  readonly authored: WebsiteAuthoredStyle;
  readonly css: CssObservation;
  /** Zero-based index in the parent's complete browser childNodes sequence. */
  readonly domChildIndex: number;
  /** Visible text and generated-content glyphs with their browser-computed typography. */
  readonly glyphs: readonly WebsiteFontGlyphObservation[];
  readonly id: string;
  readonly rect: {
    readonly height: number;
    readonly width: number;
    readonly x: number;
    readonly y: number;
  };
  readonly tagName: string;
  readonly text: string;
  readonly textRuns: readonly DirectTextRunObservation[];
  readonly visible: boolean;
  /** Source-authored text-decoration evidence, kept separate because it is navigation-state specific. */
  readonly authoredTextDecoration?: WebsiteAuthoredValue;
  readonly parentId?: string;
}

/** A timestamped browser measurement of one viewport-activated element. */
export interface DynamicElementSnapshot {
  readonly animationEvidence: WebsiteAnimationEvidence;
  readonly capturedAt: string;
  readonly element: ElementObservation;
}

/** Browser evidence collected while activating a dynamic element in its own viewport. */
export interface DynamicElementEvidence {
  readonly initial: DynamicElementSnapshot;
  readonly outcome: 'incomplete' | 'settled';
  readonly reason: null | string;
  readonly settled: DynamicElementSnapshot | null;
  readonly sourceRef: string;
  readonly triggered: DynamicElementSnapshot;
}

export interface PageObservation {
  readonly assets: readonly string[];
  readonly elements: readonly ElementObservation[];
  readonly links: readonly string[];
  readonly statusCode: number;
  readonly title: string;
  readonly url: string;
  readonly viewport: CrawlViewport;
  readonly dynamicElements?: readonly DynamicElementEvidence[];
  /** Loaded CSS font resources that have browser-observed source evidence. */
  readonly fontAssets?: readonly string[];
  readonly mobileNavigation?: readonly WebsiteMobileNavigationEvidence[];
}

export interface CrawlDiagnostic {
  readonly code:
    | 'blocked'
    | 'breakpoint'
    | 'conflict'
    | 'duplicate'
    | 'limit'
    | 'redirect'
    | 'robots'
    | 'unreachable';
  readonly message: string;
  readonly sourceUrl: string;
  readonly url: string;
  readonly captureFingerprint?: string;
  readonly existingCaptureFingerprint?: string;
  readonly finalUrl?: string;
  readonly viewportId?: string;
}

export interface CrawlResult {
  readonly breakpointCoverage: readonly BreakpointCoverage[];
  readonly breakpointEvidence: readonly BreakpointEvidence[];
  readonly diagnostics: readonly CrawlDiagnostic[];
  readonly document: WebsiteObservationDocument;
  readonly recognition: WebsiteRecognitionDocument;
}
