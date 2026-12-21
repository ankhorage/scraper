import { createHash } from 'node:crypto';

import type { WebsitePageObservation } from '@ankhorage/contracts/website';

import type { PageObservation } from '../../../types/public.js';

/*** Deduplicate navigation targets while retaining a semantically current source when one exists. */
export const collectNavigation = (
  pages: readonly PageObservation[],
): WebsitePageObservation['navigation'] => {
  const links = pages.flatMap((page) => page.elements.filter((element) => element.attributes.href));
  const elements = new Map(
    pages.flatMap((page) => page.elements).map((element) => [element.id, element]),
  );
  const navigationByUrl = links.reduce<Map<string, PageObservation['elements'][number]>>(
    (navigation, element) => {
      const url = element.attributes.href;
      if (!url) return navigation;
      const existing = navigation.get(url);
      if (
        existing === undefined ||
        (!isCurrentPageNavigation(existing, elements) && isCurrentPageNavigation(element, elements))
      ) {
        navigation.set(url, element);
      }
      return navigation;
    },
    new Map(),
  );
  return [...navigationByUrl.values()].map((element) => ({
    ...currentPageEvidence(element, elements),
    id: hash(element.attributes.href ?? ''),
    label: element.text,
    sourceRef: element.id,
    url: element.attributes.href ?? '',
  }));
};

/*** Retain style evidence only on the source-bound navigation item proven to represent the current page. */
const currentPageEvidence = (
  element: PageObservation['elements'][number],
  elements: ReadonlyMap<string, PageObservation['elements'][number]>,
) =>
  isCurrentPageNavigation(element, elements)
    ? {
        currentPageBackground: element.authored.background,
        currentPageColor: element.css.color,
        currentPageTextDecoration: element.authoredTextDecoration ?? { status: 'unknown' as const },
      }
    : {};

/*** Recognize current-page semantics on a link or its DOM ancestors without URL or color inference. */
const isCurrentPageNavigation = (
  element: PageObservation['elements'][number],
  elements: ReadonlyMap<string, PageObservation['elements'][number]>,
): boolean => {
  const current = (candidate: PageObservation['elements'][number]): boolean =>
    candidate.attributes['aria-current'] === 'page' ||
    candidate.attributes['aria-current'] === 'true' ||
    /(?:^|\s)current[-_]menu[-_]item(?:\s|$)|(?:^|\s)current[-_]page[-_]item(?:\s|$)/.test(
      candidate.attributes.class ?? '',
    );
  let candidate: PageObservation['elements'][number] | undefined = element;
  while (candidate !== undefined) {
    if (current(candidate)) return true;
    candidate = candidate.parentId === undefined ? undefined : elements.get(candidate.parentId);
  }
  return false;
};

/*** Create a stable short identifier without exporting raw source content. */
const hash = (value: string): string =>
  createHash('sha256').update(value).digest('hex').slice(0, 24);
