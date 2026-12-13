import type { CrawlDiagnostic } from '../../../types/public.js';

/*** Identify the next request that was not navigated because the request budget was exhausted. */
export const limitDiagnostic = (entry: {
  readonly sourceUrl: string;
  readonly url: string;
}): CrawlDiagnostic => ({
  code: 'limit',
  message: 'The configured requested URL limit was reached.',
  sourceUrl: entry.sourceUrl,
  url: entry.url,
});
