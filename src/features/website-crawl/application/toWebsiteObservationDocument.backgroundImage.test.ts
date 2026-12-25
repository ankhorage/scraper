import { expect, test } from 'bun:test';

import type { PageObservation } from '../../../types/public.js';

import { toWebsiteObservationDocument } from './toWebsiteObservationDocument.js';
import { pageObservation } from './toWebsiteObservationDocument.test.js';

const url = 'https://example.test/shape1-horiz.png';

/*** Gives the body element one computed background image. */
function withBackground(backgroundImage: string): PageObservation {
  return {
    ...pageObservation,
    elements: pageObservation.elements.map((element) =>
      element.tagName === 'body'
        ? { ...element, css: { ...element.css, backgroundImage } }
        : element,
    ),
  };
}

test('registers a background image as an asset of its container, not as node media', () => {
  const page = withBackground(`linear-gradient(red, blue), url("${url}")`);
  const document = toWebsiteObservationDocument(page.url, [page, page]);

  expect(document.pages[0]?.assets.find((asset) => asset.url === url)).toMatchObject({
    kind: 'image',
    sourceRefs: ['html:0/body:0'],
  });
  const body = document.pages[0]?.nodes.find((node) => node.sourceRef === 'html:0/body:0');
  expect(body?.media).toEqual([]);
  expect(body?.observations[0]?.css?.backgroundImage).toContain(url);
});

test('leaves inline data backgrounds out of the reusable assets', () => {
  const page = withBackground('url("data:image/png;base64,AAAA")');
  const document = toWebsiteObservationDocument(page.url, [page]);

  expect(document.pages[0]?.assets).toHaveLength(pageObservation.assets.length);
});
