import type { CrawlDiagnostic } from '../../../types/public.js';

/*** Record one proven requested-to-final mapping without inferring URL equivalence. */
export const recordRedirectDiagnostic = (
  diagnostics: CrawlDiagnostic[],
  redirects: Set<string>,
  sourceUrl: string,
  url: string,
  finalUrl: string,
): void => {
  if (url === finalUrl || redirects.has(`${url}\u0000${finalUrl}`)) return;
  redirects.add(`${url}\u0000${finalUrl}`);
  diagnostics.push({
    code: 'redirect',
    finalUrl,
    message: 'The requested URL redirected to the canonical final URL.',
    sourceUrl,
    url,
  });
};
