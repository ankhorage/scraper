import type { DirectTextRunObservation } from '../../../../types/public.js';

declare global {
  var __ankhorageScraperExtractDirectTextRuns: (
    element: Element,
  ) => readonly DirectTextRunObservation[];
}

/*** Install browser extraction of separate direct text nodes without normalizing their whitespace. */
export const installBrowserTextRuns = (): void => {
  globalThis.__ankhorageScraperExtractDirectTextRuns = (element) =>
    [...element.childNodes].reduce<readonly DirectTextRunObservation[]>(
      (runs, node, domChildIndex) => {
        if (node.nodeType !== Node.TEXT_NODE) return runs;
        const text = node.textContent ?? '';
        const start = runs.at(-1)?.end ?? 0;
        return [...runs, { domChildIndex, end: start + text.length, start, text }];
      },
      [],
    );
};
