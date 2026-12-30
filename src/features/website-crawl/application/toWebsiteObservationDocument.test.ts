import { createHash } from 'node:crypto';

import { expect, test } from 'bun:test';

import type { PageObservation } from '../../../types/public.js';

import { toWebsiteObservationDocument } from './toWebsiteObservationDocument.js';
import { unknownAuthored } from './unknownAuthored.js';

test('retains opened mobile navigation geometry and source references', () => {
  const evidence = {
    availability: { missing: null, status: 'available' as const },
    containingBlock: { height: 64, width: 390, x: 0, y: 0 },
    containingBlockSourceRef: 'html:0/body:0/header:0',
    direction: 'ltr',
    headerSourceRef: 'html:0/body:0/header:0',
    linkTextAlign: 'right',
    panel: { height: 200, width: 190, x: 184, y: 64 },
    panelSourceRef: 'html:0/body:0/header:0/nav:0',
    position: 'absolute',
    textAlign: 'right',
    triggerSourceRef: 'html:0/body:0/header:0/button:0',
    viewport: { height: 844, width: 390, x: 0, y: 0 },
    viewportId: 'mobile',
  };
  const captured = { ...pageObservation, mobileNavigation: [evidence] };
  expect(
    toWebsiteObservationDocument('https://example.test/', [captured]).pages[0]?.mobileNavigation,
  ).toEqual([evidence]);
});

test('preserves ARIA relationships, structured attributes, media kinds, and SVG icon sources', () => {
  const document = toWebsiteObservationDocument('https://example.test/', [pageObservation]);
  const [page] = document.pages;
  const tab = page?.nodes.find((node) => node.dom.attributes.id === 'account-tab');
  const video = page?.nodes.find((node) => node.dom.tagName === 'source');
  const icon = page?.nodes.find((node) => node.dom.tagName === 'use');

  expect(tab?.dom.attributes).toMatchObject({
    'aria-controls': 'account-panel',
    'aria-selected': 'true',
    itemprop: 'name',
    role: 'tab',
  });
  expect(video?.media).toEqual([
    expect.objectContaining({ kind: 'video', url: 'https://example.test/intro.mp4' }),
  ]);
  expect(page?.assets.map((asset) => asset.url)).toEqual([
    'https://example.test/icons.svg#account',
    'https://example.test/intro.mp4',
  ]);
  expect(icon?.media).toEqual([
    expect.objectContaining({ kind: 'image', url: 'https://example.test/icons.svg#account' }),
  ]);
});

test('publishes authored evidence on the node observation without deriving it from rects', () => {
  const [page] = toWebsiteObservationDocument('https://example.test/', [pageObservation]).pages;
  const observations = page?.nodes.flatMap((node) => node.observations) ?? [];
  expect(observations.length).toBeGreaterThan(0);
  observations.forEach((observation) => {
    expect(observation.authored).toEqual(unknownAuthored);
  });
});

test('preserves visible glyph evidence on its source node observation', () => {
  const glyph = {
    color: 'rgb(217, 51, 58)',
    fontFamily: '"Test Icon"',
    fontSize: '20px',
    fontSource: { status: 'absent' as const },
    fontStyle: 'normal',
    fontWeight: '900',
    glyph: '',
    pseudo: '::before' as const,
    sourceRef: 'html:0/body:0/button:0',
  };
  const document = toWebsiteObservationDocument('https://example.test/', [
    {
      ...pageObservation,
      elements: pageObservation.elements.map((element) =>
        element.id === glyph.sourceRef ? { ...element, glyphs: [glyph] } : element,
      ),
    },
  ]);
  const button = document.pages[0]?.nodes.find((node) => node.sourceRef === glyph.sourceRef);

  expect(button?.observations).toHaveLength(1);
  expect(button?.observations[0]).toMatchObject({
    glyphs: [glyph],
    stateId: 'default',
    viewportId: 'desktop',
  });
});

test('links a verified glyph only to its retained canonical font asset', () => {
  const fontUrl = 'https://example.test/fonts/test-icon.woff2';
  const fontId = createHash('sha256').update(fontUrl).digest('hex').slice(0, 24);
  const glyph = {
    color: 'rgb(217, 51, 58)',
    fontFamily: 'Test Icon',
    fontSize: '20px',
    fontSource: { asset: { mediaId: fontId }, status: 'verified' as const },
    fontStyle: 'normal',
    fontWeight: '900',
    glyph: '',
    pseudo: '::before' as const,
    sourceRef: 'html:0/body:0/button:0',
  };
  const document = toWebsiteObservationDocument('https://example.test/', [
    {
      ...pageObservation,
      assets: [...pageObservation.assets, fontUrl],
      elements: pageObservation.elements.map((element) =>
        element.id === glyph.sourceRef ? { ...element, glyphs: [glyph] } : element,
      ),
      fontAssets: [fontUrl],
    },
  ]);
  const [page] = document.pages;
  const button = page?.nodes.find((node) => node.sourceRef === glyph.sourceRef);
  const asset = page?.assets.find((candidate) => candidate.id === fontId);

  expect(button?.observations[0]?.glyphs).toEqual([glyph]);
  expect(asset).toMatchObject({
    id: glyph.fontSource.asset.mediaId,
    kind: 'document',
    sourceRefs: [glyph.sourceRef],
    url: fontUrl,
  });
});

const emptyCss = {
  alignContent: 'normal',
  alignItems: 'normal',
  alignSelf: 'auto',
  backgroundColor: 'transparent',
  backgroundImage: 'none',
  backgroundPosition: '0% 0%',
  backgroundRepeat: 'repeat',
  backgroundSize: 'auto',
  borderColor: 'currentcolor',
  borderRadius: '0px',
  borderWidth: '0px',
  boxShadow: 'none',
  color: 'rgb(0, 0, 0)',
  display: 'block',
  flexBasis: 'auto',
  flexDirection: 'row',
  flexGrow: '0',
  flexShrink: '1',
  flexWrap: 'nowrap',
  fontFamily: 'sans-serif',
  fontSize: '16px',
  fontStyle: 'normal',
  fontWeight: '400',
  gap: 'normal',
  gridAutoColumns: 'auto',
  gridAutoFlow: 'row',
  gridAutoRows: 'auto',
  gridColumn: 'auto',
  gridColumnEnd: 'auto',
  gridColumnStart: 'auto',
  gridRow: 'auto',
  gridRowEnd: 'auto',
  gridRowStart: 'auto',
  gridTemplateColumns: 'none',
  gridTemplateRows: 'none',
  justifyContent: 'normal',
  justifyItems: 'normal',
  justifySelf: 'auto',
  letterSpacing: 'normal',
  lineHeight: 'normal',
  margin: { bottom: '0px', left: '0px', right: '0px', top: '0px' },
  opacity: '1',
  order: '0',
  overflow: 'visible',
  overflowX: 'visible',
  overflowY: 'visible',
  padding: { bottom: '0px', left: '0px', right: '0px', top: '0px' },
  placeContent: 'normal',
  placeItems: 'normal',
  placeSelf: 'auto',
  position: 'static',
  textAlign: 'start',
  textDecoration: 'none',
  visibility: 'visible',
};

export const pageObservation: PageObservation = {
  assets: ['https://example.test/icons.svg#account', 'https://example.test/intro.mp4'],
  elements: [
    element({ id: 'html:0', tagName: 'html' }),
    element({ id: 'html:0/body:0', parentId: 'html:0', tagName: 'body' }),
    element({
      attributes: {
        'aria-controls': 'account-panel',
        'aria-selected': 'true',
        id: 'account-tab',
        itemprop: 'name',
        role: 'tab',
      },
      id: 'html:0/body:0/button:0',
      parentId: 'html:0/body:0',
      tagName: 'button',
    }),
    element({
      id: 'html:0/body:0/video:1',
      parentId: 'html:0/body:0',
      tagName: 'video',
    }),
    element({
      attributes: { src: 'https://example.test/intro.mp4' },
      id: 'html:0/body:0/video:1/source:0',
      parentId: 'html:0/body:0/video:1',
      tagName: 'source',
    }),
    element({
      attributes: { href: 'https://example.test/icons.svg#account' },
      id: 'html:0/body:0/svg:2/use:0',
      parentId: 'html:0/body:0/svg:2',
      tagName: 'use',
    }),
  ],
  links: [],
  statusCode: 200,
  title: 'Example',
  url: 'https://example.test/',
  viewport: { height: 900, id: 'desktop', width: 1440 },
};

/*** Create the minimum browser fact needed by this document-conversion unit test. */
function element({
  attributes = {},
  id,
  parentId,
  tagName,
}: {
  readonly id: string;
  readonly tagName: string;
  readonly attributes?: Readonly<Record<string, string>>;
  readonly parentId?: string;
}): PageObservation['elements'][number] {
  return {
    attributes,
    authored: unknownAuthored,
    css: emptyCss,
    domChildIndex: 0,
    glyphs: [],
    id,
    ...(parentId === undefined ? {} : { parentId }),
    rect: { height: 10, width: 10, x: 0, y: 0 },
    tagName,
    text: '',
    textRuns: [],
    visible: true,
  };
}

/*** Create a navigation link with directly observed default-state foreground color. */
export function navigationElement({
  attributes,
  background = unknownAuthored.background,
  color,
  id,
  parentId,
  textDecoration,
}: {
  readonly attributes: Readonly<Record<string, string>>;
  readonly color: string;
  readonly id: string;
  readonly background?: PageObservation['elements'][number]['authored']['background'];
  readonly parentId?: string;
  readonly textDecoration?: PageObservation['elements'][number]['authoredTextDecoration'];
}): PageObservation['elements'][number] {
  return {
    ...element({ attributes, id, ...(parentId === undefined ? {} : { parentId }), tagName: 'a' }),
    authored: { ...unknownAuthored, background },
    ...(textDecoration === undefined ? {} : { authoredTextDecoration: textDecoration }),
    css: { ...emptyCss, color },
  };
}
