import { expect, test } from 'bun:test';

import type { PageObservation } from '../../../types/public.js';

import { toWebsiteObservationDocument } from './toWebsiteObservationDocument.js';
import { unknownAuthored } from './unknownAuthored.js';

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

const pageObservation: PageObservation = {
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
    id,
    ...(parentId === undefined ? {} : { parentId }),
    rect: { height: 10, width: 10, x: 0, y: 0 },
    tagName,
    text: '',
    textRuns: [],
    visible: true,
  };
}
