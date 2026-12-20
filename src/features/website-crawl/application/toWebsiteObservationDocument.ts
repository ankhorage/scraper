import { createHash } from 'node:crypto';

import type {
  WebsiteNodeObservation,
  WebsiteObservationDocument,
  WebsiteObservedNode,
  WebsitePageObservation,
  WebsiteSemanticAttributeName,
} from '@ankhorage/contracts/website';

import type { PageObservation } from '../../../types/public.js';

/*** Convert browser facts into the published portable website observation document. */
export const toWebsiteObservationDocument = (
  sourceUrl: string,
  pages: readonly PageObservation[],
): WebsiteObservationDocument => {
  const collectedAt = new Date().toISOString();
  const siteId = hash(sourceUrl);
  return {
    collectedAt,
    documentId: `website:${siteId}`,
    pages: groupPages(pages, collectedAt),
    schemaVersion: 1,
    site: { id: siteId, url: sourceUrl },
    source: {
      crawlId: hash(`${sourceUrl}:${collectedAt}`),
      crawlerId: '@ankhorage/scraper',
      crawlerVersion: '0.1.0',
      revision: null,
    },
  };
};

/*** Group one capture per viewport into a single canonical page record. */
const groupPages = (
  pages: readonly PageObservation[],
  collectedAt: string,
): WebsitePageObservation[] =>
  [...groupCapturesByUrl(pages).entries()].map(([url, captures]) => ({
    assets: collectAssets(captures),
    id: hash(url),
    navigation: collectNavigation(captures),
    nodes: collectNodes(captures, collectedAt),
    path: new URL(url).pathname,
    states: collectStates(captures),
    url,
    viewports: captures
      .map(({ viewport }) => ({ ...viewport, devicePixelRatio: 1 }))
      .sort((left, right) => left.id.localeCompare(right.id)),
  }));

/*** Group captures by canonical URL without allowing viewport order to duplicate page records. */
const groupCapturesByUrl = (pages: readonly PageObservation[]): Map<string, PageObservation[]> => {
  const capturesByUrl = new Map<string, PageObservation[]>();
  for (const page of pages) {
    const captures = capturesByUrl.get(page.url) ?? [];
    captures.push(page);
    capturesByUrl.set(page.url, captures);
  }
  return new Map([...capturesByUrl.entries()].sort(([left], [right]) => left.localeCompare(right)));
};

/*** Retain every stable DOM node once and append its viewport-specific observations. */
const collectNodes = (
  pages: readonly PageObservation[],
  collectedAt: string,
): WebsiteObservedNode[] => {
  const elements = pages.flatMap((page) => page.elements.map((element) => ({ element, page })));
  const tagNames = new Map(elements.map(({ element }) => [element.id, element.tagName]));
  return [...new Map(elements.map(({ element }) => [element.id, element])).values()].map(
    (element) => nodeFor(element, elements, tagNames, collectedAt),
  );
};

/*** Convert one retained browser element into a source-linked portable website node. */
const nodeFor = (
  element: PageObservation['elements'][number],
  elements: readonly {
    readonly element: PageObservation['elements'][number];
    readonly page: PageObservation;
  }[],
  tagNames: ReadonlyMap<string, string>,
  collectedAt: string,
): WebsiteObservedNode => {
  const source = mediaSource(element);
  return {
    ancestorSourceRefs: ancestors(element.id),
    dom: {
      attributes: element.attributes,
      childIndex: childIndex(element.id),
      domChildIndex: element.domChildIndex,
      tagName: element.tagName,
    },
    links: element.attributes.href
      ? [{ label: element.text || null, sourceRef: element.id, url: element.attributes.href }]
      : [],
    media: source
      ? [
          {
            alt: element.attributes.alt ?? null,
            assetId: hash(source),
            kind: mediaKind(element.tagName, tagNames.get(element.parentId ?? '')),
            sourceRef: element.id,
            url: source,
          },
        ]
      : [],
    observations: collectElementObservations(elements, element.id, collectedAt),
    parentSourceRef: element.parentId ?? null,
    sourceRef: element.id,
    textRuns: element.textRuns.map((textRun) => ({ ...textRun, sourceRef: element.id })),
  };
};

/*** Map one stable DOM node across default and retained dynamic browser states. */
const collectElementObservations = (
  elements: readonly {
    readonly element: PageObservation['elements'][number];
    readonly page: PageObservation;
  }[],
  sourceRef: string,
  collectedAt: string,
) =>
  elements
    .filter((candidate) => candidate.element.id === sourceRef)
    .flatMap(({ element, page }) => [
      defaultNodeObservation(page, element, collectedAt),
      ...dynamicNodeObservations(page, sourceRef),
    ])
    .sort(
      (left, right) =>
        left.viewportId.localeCompare(right.viewportId) ||
        left.stateId.localeCompare(right.stateId),
    );

/*** Map the ordinary page extraction into the canonical default state. */
const defaultNodeObservation = (
  page: PageObservation,
  element: PageObservation['elements'][number],
  collectedAt: string,
) => ({
  authored: element.authored,
  availability: { missing: null, status: 'available' as const },
  css: element.css,
  glyphs: element.glyphs,
  provenance: { capturedAt: collectedAt, method: 'browser' as const, sourceUrl: page.url },
  rect: element.rect,
  semanticAttributes: observeSemanticAttributes(element),
  stateId: 'default',
  viewportId: page.viewport.id,
});

/*** Retain the dynamic browser evidence as canonical state-specific node observations. */
const dynamicNodeObservations = (page: PageObservation, sourceRef: string) =>
  (page.dynamicElements ?? [])
    .filter((evidence) => evidence.sourceRef === sourceRef)
    .flatMap((evidence) => [
      dynamicObservation(page, evidence.initial, 'initial'),
      dynamicObservation(page, evidence.triggered, 'triggered'),
      ...(evidence.settled
        ? [dynamicObservation(page, evidence.settled, 'settled')]
        : [
            {
              availability: {
                missing: {
                  code: 'animation-incomplete',
                  message: evidence.reason ?? 'Unknown reason.',
                },
                status: 'missing' as const,
              },
              css: null,
              provenance: {
                capturedAt: evidence.triggered.capturedAt,
                method: 'browser' as const,
                sourceUrl: page.url,
              },
              rect: null,
              semanticAttributes: {},
              stateId: 'incomplete',
              viewportId: page.viewport.id,
            },
          ]),
    ]);

/*** Convert one timestamped browser snapshot into a portable node observation. */
const dynamicObservation = (
  page: PageObservation,
  snapshot: NonNullable<PageObservation['dynamicElements']>[number]['initial'],
  stateId: 'initial' | 'settled' | 'triggered',
) => ({
  availability: { missing: null, status: 'available' as const },
  animationEvidence: snapshot.animationEvidence,
  authored: snapshot.element.authored,
  css: snapshot.element.css,
  glyphs: snapshot.element.glyphs,
  provenance: { capturedAt: snapshot.capturedAt, method: 'browser' as const, sourceUrl: page.url },
  rect: snapshot.element.rect,
  semanticAttributes: observeSemanticAttributes(snapshot.element),
  stateId,
  viewportId: page.viewport.id,
});

/*** Only publish state-specific semantic values directly observed on this browser element. */
const observeSemanticAttributes = (
  element: PageObservation['elements'][number],
): NonNullable<WebsiteNodeObservation['semanticAttributes']> =>
  Object.fromEntries(
    Object.entries(element.attributes).filter(([name]) => semanticAttributeNames.has(name)),
  );

const semanticAttributeNames: ReadonlySet<string> = new Set<WebsiteSemanticAttributeName>([
  'aria-label',
  'aria-valuemax',
  'aria-valuemin',
  'aria-valuenow',
  'aria-valuetext',
  'role',
  'value',
]);

/*** Declare only the browser states actually retained across the page's viewport captures. */
const collectStates = (pages: readonly PageObservation[]) => {
  const hasDynamicEvidence = pages.some((page) => (page.dynamicElements?.length ?? 0) > 0);
  const hasSettledEvidence = pages.some((page) =>
    page.dynamicElements?.some((evidence) => evidence.outcome === 'settled'),
  );
  const hasIncompleteEvidence = pages.some((page) =>
    page.dynamicElements?.some((evidence) => evidence.outcome === 'incomplete'),
  );
  return [
    { id: 'default', name: 'default' },
    ...(hasDynamicEvidence
      ? [
          { id: 'initial', name: 'initial before viewport activation' },
          { id: 'triggered', name: 'after viewport activation' },
          ...(hasSettledEvidence
            ? [{ id: 'settled', name: 'settled after viewport activation' }]
            : []),
        ]
      : []),
    ...(hasIncompleteEvidence
      ? [{ id: 'incomplete', name: 'viewport activation incomplete' }]
      : []),
  ];
};

/*** Deduplicate source-linked navigation observations while preserving DOM order. */
const collectNavigation = (pages: readonly PageObservation[]) => {
  const links = pages.flatMap((page) => page.elements.filter((element) => element.attributes.href));
  return links.reduce<WebsitePageObservation['navigation']>((navigation, element) => {
    const url = element.attributes.href;
    if (!url || navigation.some((item) => item.url === url)) return navigation;
    return [
      ...navigation,
      {
        ...(isCurrentPageNavigation(element, pages) ? { currentPageColor: element.css.color } : {}),
        id: hash(url),
        label: element.text,
        sourceRef: element.id,
        url,
      },
    ];
  }, []);
};

/*** Recognize the portable current-page semantics exposed by a link or one of its DOM ancestors. */
const isCurrentPageNavigation = (
  element: PageObservation['elements'][number],
  pages: readonly PageObservation[],
): boolean => {
  const elements = new Map(pages.flatMap((page) => page.elements).map((candidate) => [candidate.id, candidate]));
  const current = (candidate: PageObservation['elements'][number]): boolean =>
    candidate.attributes['aria-current'] !== undefined ||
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

/*** Deduplicate media assets while retaining the exact observed source references. */
const collectAssets = (pages: readonly PageObservation[]) =>
  [...new Set(pages.flatMap((page) => page.assets))].sort().map((url) => assetFor(url, pages));

/*** Retain the browser-observed media kind instead of labeling every asset as an image. */
const assetFor = (url: string, pages: readonly PageObservation[]) => {
  const elements = pages.flatMap((page) => page.elements);
  const tagNames = new Map(elements.map((element) => [element.id, element.tagName]));
  const sourceElements = elements.filter((element) => mediaSource(element) === url);
  const fontSourceRefs = elements.flatMap((element) =>
    element.glyphs
      .filter(
        (glyph) =>
          glyph.fontSource.status === 'verified' && glyph.fontSource.asset.mediaId === hash(url),
      )
      .map((glyph) => glyph.sourceRef),
  );
  const isFontAsset = pages.some((page) => page.fontAssets?.includes(url));
  return {
    contentType: null,
    id: hash(url),
    kind: isFontAsset
      ? 'document'
      : mediaKind(
          sourceElements[0]?.tagName ?? 'img',
          tagNames.get(sourceElements[0]?.parentId ?? ''),
        ),
    sourceRefs: isFontAsset
      ? [...new Set(fontSourceRefs)].sort()
      : sourceElements.map((element) => element.id),
    url,
  };
};

/*** Derive a portable ancestry list from a stable DOM path. */
const ancestors = (sourceRef: string): string[] =>
  sourceRef
    .split('/')
    .slice(0, -1)
    .map((_, index, parts) => parts.slice(0, index + 1).join('/'));

/*** Read the child index from the final stable DOM path segment. */
const childIndex = (sourceRef: string): number => Number(sourceRef.split(':').at(-1));

/*** Preserve media kind without semantic component recognition. */
const mediaKind = (
  tagName: string,
  parentTagName: string | undefined,
): 'audio' | 'document' | 'embed' | 'image' | 'video' =>
  tagName === 'audio' || (tagName === 'source' && parentTagName === 'audio')
    ? 'audio'
    : tagName === 'video' || (tagName === 'source' && parentTagName === 'video')
      ? 'video'
      : tagName === 'iframe'
        ? 'embed'
        : 'image';

/*** Read a direct media source, including the SVG `use` source that defines an authored icon. */
const mediaSource = (element: PageObservation['elements'][number]): string | undefined =>
  element.attributes.src ??
  (element.tagName === 'use'
    ? (element.attributes.href ?? element.attributes['xlink:href'])
    : undefined);

/*** Create a stable short identifier without exporting raw source content. */
const hash = (value: string): string =>
  createHash('sha256').update(value).digest('hex').slice(0, 24);
