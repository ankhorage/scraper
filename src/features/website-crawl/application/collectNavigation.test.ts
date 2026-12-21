import { expect, test } from 'bun:test';

import { toWebsiteObservationDocument } from './toWebsiteObservationDocument.js';
import { navigationElement, pageObservation } from './toWebsiteObservationDocument.test.js';

test('retains only the computed color and source identity of current-page navigation', () => {
  const current = navigationElement({
    attributes: { 'aria-current': 'page', href: 'https://example.test/current' },
    color: 'rgb(121, 46, 147)',
    id: 'html:0/body:0/a:1',
  });
  const semanticCurrent = navigationElement({
    attributes: {
      class: 'menu-item current_page_item',
      href: 'https://example.test/semantic-current',
    },
    color: 'rgb(15, 35, 55)',
    id: 'html:0/body:0/a:2',
  });
  const ancestor = navigationElement({
    attributes: { class: 'current-menu-ancestor', href: 'https://example.test/ancestor' },
    color: 'rgb(61, 62, 63)',
    id: 'html:0/body:0/a:3',
  });
  const hover = navigationElement({
    attributes: { class: 'is-hovered', href: 'https://example.test/hover' },
    color: 'rgb(64, 65, 66)',
    id: 'html:0/body:0/a:4',
  });
  const ariaFalse = navigationElement({
    attributes: { 'aria-current': 'false', href: 'https://example.test/false' },
    color: 'rgb(67, 68, 69)',
    id: 'html:0/body:0/a:5',
  });
  const [page] = toWebsiteObservationDocument('https://example.test/', [
    {
      ...pageObservation,
      elements: [...pageObservation.elements, current, semanticCurrent, ancestor, hover, ariaFalse],
    },
  ]).pages;
  const navigationByUrl = new Map(page?.navigation.map((item) => [item.url, item]));

  expect(navigationByUrl.get('https://example.test/current')?.currentPageColor).toBe(
    current.css.color,
  );
  expect(navigationByUrl.get('https://example.test/current')?.sourceRef).toBe(current.id);
  expect(navigationByUrl.get('https://example.test/semantic-current')?.currentPageColor).toBe(
    semanticCurrent.css.color,
  );
  [ancestor, hover, ariaFalse].forEach((link) => {
    expect(navigationByUrl.get(link.attributes.href ?? '')?.currentPageColor).toBeUndefined();
  });
});

test('prefers an active navigation source over an earlier regular link to the same URL', () => {
  const url = 'https://example.test/current';
  const regular = navigationElement({
    attributes: { href: url },
    color: 'rgb(0, 0, 0)',
    id: 'html:0/body:0/a:1',
  });
  const current = navigationElement({
    attributes: { 'aria-current': 'true', href: url },
    color: 'rgb(121, 46, 147)',
    id: 'html:0/body:0/a:2',
  });
  const [page] = toWebsiteObservationDocument('https://example.test/', [
    { ...pageObservation, elements: [...pageObservation.elements, regular, current] },
  ]).pages;
  const navigation = page?.navigation.find((item) => item.url === url);

  expect(navigation?.currentPageColor).toBe(current.css.color);
  expect(navigation?.sourceRef).toBe(current.id);
});
