import { expect } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';
import type { WebsiteRecognitionDocument } from '@ankhorage/contracts/website';

/*** Verify the released recognizer emits canonical UiNodes while retaining browser evidence separately. */
export const assertWordPressRecognitionHandoff = (
  recognition: WebsiteRecognitionDocument,
  homeUrl: string,
): void => {
  const home = recognition.pages.find((page) => page.url === homeUrl);
  if (home === undefined) throw new Error('Missing home recognition output.');
  const nodes = flattenUiNodes(home.root);
  const media = recognition.media.find((item) => item.originalUrl === `${homeUrl}hero.png`);
  expect(home.root.type).toBe('View');
  expect(nodes.some((node) => node.type === 'Link' && node.props?.href === `${homeUrl}about`)).toBe(
    true,
  );
  expect(nodes.some((node) => node.type === 'RichText' && node.props?.html === 'red')).toBe(true);
  expect(media).toBeDefined();
  const image = nodes.find((node) => node.type === 'Image');
  expect(image?.props).toEqual({
    alt: 'Fixture hero',
    height: 18,
    source: media?.asset,
  });
  expect(home.nodes.some((node) => node.sourceRefs.length > 0)).toBe(true);
  expect(home.nodes.some((node) => node.responsive.length > 0)).toBe(true);
  expect(
    nodes.some(
      (node) =>
        node.type === 'View' &&
        node.props?.when === false &&
        node.children?.some(
          (child) => child.type === 'RichText' && child.props?.html === 'Hidden',
        ) === true,
    ),
  ).toBe(true);
  expect(recognition.designTokens.length).toBeGreaterThan(0);
  expect(
    recognition.navigation.some((item) => item.label === 'About' && item.url === `${homeUrl}about`),
  ).toBe(true);
};

/*** Flatten the emitted recursive UiNode tree without interpreting component meaning in Scraper. */
const flattenUiNodes = (node: UiNode): readonly UiNode[] => [
  node,
  ...(node.children ?? []).flatMap(flattenUiNodes),
];
