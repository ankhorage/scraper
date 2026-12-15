import { createServer, type Server } from 'node:http';

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { createWebsiteCrawler } from '../../../index.js';
import type { CrawlResult } from '../../../types/public.js';

import { assertWordPressRecognitionHandoff } from './wordpressRecognitionHandoff.test.js';

let origin = '';
let server: Server;

beforeAll(async () => {
  server = createFixtureServer();
  origin = await listenAsync(server);
});

afterAll(async () => closeAsync(server));
describe('createWebsiteCrawler public acceptance', () => {
  test(
    'crawls two pages and viewports through the real Chromium-backed public endpoint',
    testCrawlerAsync,
    30_000,
  );
  test(
    'deduplicates redirected aliases through the real Chromium-backed public endpoint',
    testRedirectCanonicalizationAsync,
    30_000,
  );
  test(
    'discovers viewport-specific links from one redirected canonical page',
    testResponsiveCanonicalLinksAsync,
    30_000,
  );
  test(
    'discovers nested CSS viewport conditions without selecting container queries',
    testAutomaticBreakpointDiscoveryAsync,
    30_000,
  );
  test(
    'retains JavaScript-only responsive navigation without authored media queries',
    testJavaScriptResponsiveNavigationAsync,
    30_000,
  );
});
const testCrawlerAsync = async (): Promise<void> => {
  const crawler = createWebsiteCrawler({
    allowPrivateHostsForTests: true,
    launchArguments: chromiumLaunchArguments,
  });
  const result = await crawler.crawlWebsiteAsync({
    maxDepth: 1,
    maxPages: 2,
    navigationTimeoutMs: 10_000,
    url: `${origin}/`,
    viewports: [
      { height: 900, id: 'desktop', width: 1440 },
      { height: 800, id: 'tablet', width: 768 },
    ],
  });
  const home = result.document.pages.find((page) => page.url === `${origin}/`);
  const about = result.document.pages.find((page) => page.url === `${origin}/about`);
  const red = home?.nodes.find((node) => node.textRuns.some((run) => run.text === 'red'));
  expect(result.diagnostics).toEqual([]);
  expect(result.document.pages).toHaveLength(2);
  expect(home?.viewports.map((viewport) => viewport.id)).toEqual(['desktop', 'tablet']);
  expect(about?.viewports.map((viewport) => viewport.id)).toEqual(['desktop', 'tablet']);
  expect(home?.nodes.filter((node) => node.dom.tagName === 'article')).toHaveLength(3);
  expect(red?.observations[0]?.css?.color).toContain('255');
  expect(
    home?.nodes.some(
      (node) =>
        node.textRuns.some((run) => run.text === 'Hidden') &&
        node.observations.every((observation) => observation.css?.display === 'none'),
    ),
  ).toBe(true);
  expect(home?.navigation).toHaveLength(1);
  expect(home?.navigation[0]?.url).toBe(`${origin}/about`);
  assertWordPressRecognitionHandoff(result.recognition, `${origin}/`);
};

const testRedirectCanonicalizationAsync = async (): Promise<void> => {
  const crawler = createWebsiteCrawler({
    allowPrivateHostsForTests: true,
    launchArguments: chromiumLaunchArguments,
  });
  const result = await crawler.crawlWebsiteAsync({
    maxDepth: 1,
    maxPages: 3,
    navigationTimeoutMs: 10_000,
    url: `${origin}/aliases`,
    viewports: [
      { height: 900, id: 'desktop', width: 1440 },
      { height: 844, id: 'mobile', width: 390 },
    ],
  });
  const aliases = result.document.pages.find((page) => page.url === `${origin}/aliases`);
  const contact = result.document.pages.find((page) => page.url === `${origin}/kontakt/`);
  const contactMain = contact?.nodes.find((node) => node.dom.tagName === 'main');
  const sourceRefs = contact?.nodes.map((node) => node.sourceRef) ?? [];
  expect(result.document.pages).toHaveLength(2);
  expect(contact?.viewports.map((viewport) => viewport.id)).toEqual(['desktop', 'mobile']);
  expect(new Set(sourceRefs).size).toBe(sourceRefs.length);
  expect(aliases?.navigation.map((item) => item.url)).toEqual([
    `${origin}/kontakt`,
    `${origin}/kontakt/`,
  ]);
  expect(contact?.assets.map((asset) => asset.url)).toEqual([`${origin}/contact.png`]);
  expect(contactMain?.observations[0]?.css?.color).toBe('rgb(255, 0, 0)');
  expect(contactMain?.observations[0]?.provenance.sourceUrl).toBe(`${origin}/kontakt/`);
  expect(
    contact?.nodes.every(
      (node) =>
        new Set(
          node.observations.map(
            (observation) => `${observation.viewportId}:${observation.stateId}`,
          ),
        ).size === node.observations.length,
    ),
  ).toBe(true);
  expect(result.diagnostics.some((diagnostic) => diagnostic.code === 'redirect')).toBe(true);
  expect(result.diagnostics.some((diagnostic) => diagnostic.code === 'duplicate')).toBe(true);
};

const testResponsiveCanonicalLinksAsync = async (): Promise<void> => {
  const crawler = createWebsiteCrawler({
    allowPrivateHostsForTests: true,
    launchArguments: chromiumLaunchArguments,
  });
  const result = await crawler.crawlWebsiteAsync({
    maxDepth: 1,
    maxPages: 3,
    navigationTimeoutMs: 10_000,
    url: `${origin}/responsive-alias`,
    viewports: [
      { height: 900, id: 'desktop', width: 1440 },
      { height: 844, id: 'mobile', width: 390 },
    ],
  });

  const responsive = result.document.pages.find((page) => page.url === `${origin}/responsive`);
  expect(new Set(result.document.pages.map((page) => page.url))).toEqual(
    new Set([`${origin}/responsive`, `${origin}/desktop-only`, `${origin}/mobile-only`]),
  );
  expect(responsive?.viewports.map((viewport) => viewport.id)).toEqual(['desktop', 'mobile']);
  expect(result.document.pages.filter((page) => page.url === `${origin}/responsive`)).toHaveLength(
    1,
  );
  expect(result.diagnostics.some((diagnostic) => diagnostic.code === 'redirect')).toBe(true);
};

const testAutomaticBreakpointDiscoveryAsync = async (): Promise<void> => {
  const crawler = createWebsiteCrawler({
    allowPrivateHostsForTests: true,
    launchArguments: chromiumLaunchArguments,
  });
  const result = await crawler.crawlWebsiteAsync({
    maxDepth: 1,
    maxPages: 3,
    navigationTimeoutMs: 10_000,
    url: `${origin}/automatic`,
  });
  assertAutomaticBreakpointDiscovery(result);
};

const testJavaScriptResponsiveNavigationAsync = async (): Promise<void> => {
  const crawler = createWebsiteCrawler({
    allowPrivateHostsForTests: true,
    launchArguments: chromiumLaunchArguments,
  });
  const result = await crawler.crawlWebsiteAsync({
    maxDepth: 0,
    maxPages: 1,
    navigationTimeoutMs: 10_000,
    url: `${origin}/responsive`,
  });
  const responsive = result.document.pages.find((page) => page.url === `${origin}/responsive`);
  expect(
    responsive?.viewports.map((viewport) => viewport.width).sort((left, right) => left - right),
  ).toEqual([320, 1440]);
  expect(new Set(responsive?.navigation.map((item) => item.url))).toEqual(
    new Set([`${origin}/mobile-only`, `${origin}/desktop-only`]),
  );
  expect(result.breakpointCoverage[0]?.probes).toHaveLength(2);
};

const assertAutomaticBreakpointDiscovery = (result: CrawlResult): void => {
  const automatic = result.document.pages.find((page) => page.url === `${origin}/automatic`);

  expect(automatic?.viewports.map((viewport) => viewport.width)).toEqual([320, 601, 900]);
  expect(automatic?.viewports.map((viewport) => viewport.id)).toEqual([
    'auto-320',
    'auto-601',
    'auto-900',
  ]);
  expect(automatic?.navigation.map((item) => item.url)).toEqual([
    `${origin}/mobile-only`,
    `${origin}/desktop-only`,
  ]);
  const evidence = result.breakpointEvidence.map(
    (item) => `${item.kind}:${item.condition}:${item.source}`,
  );
  for (const expected of [
    'viewport:(max-width: 600px):document.styleSheets[0]',
    'viewport:(min-width: 601px):document.styleSheets[0]',
    'container:(width > 20rem):document.styleSheets[0]',
    `viewport:(min-width: 900px):${origin}/automatic.css`,
  ])
    expect(evidence.includes(expected)).toBe(true);
  expect(
    result.diagnostics.some(
      (diagnostic) =>
        diagnostic.code === 'breakpoint' &&
        diagnostic.message.includes('Container query retained as evidence'),
    ),
  ).toBe(true);
  assertAutomaticGridCaptures(automatic);
  expect(
    result.diagnostics.some(
      (diagnostic) =>
        diagnostic.code === 'breakpoint' &&
        diagnostic.message.includes('Stylesheet CSSOM could not be read'),
    ),
  ).toBe(true);
  expect(
    automatic?.nodes.every(
      (node) =>
        new Set(
          node.observations.map(
            (observation) => `${observation.viewportId}:${observation.stateId}`,
          ),
        ).size === node.observations.length,
    ),
  ).toBe(true);
};

/*** Assert the selected automatic captures retain distinct one-, two-, and three-column layouts. */
const assertAutomaticGridCaptures = (
  automatic: CrawlResult['document']['pages'][number] | undefined,
): void => {
  const responsiveGrid = automatic?.nodes.find((node) =>
    node.observations.some((observation) => observation.css?.display === 'grid'),
  );
  expect(
    responsiveGrid?.observations.map(
      (observation) => observation.css?.gridTemplateColumns.trim().split(/\s+/u).length,
    ),
  ).toEqual([1, 2, 3]);
};

const createFixtureServer = (): Server =>
  createServer((request, response) => {
    if (request.url === '/kontakt') {
      response.writeHead(302, { location: '/kontakt/' });
      response.end();
      return;
    }
    if (request.url === '/responsive-alias') {
      response.writeHead(302, { location: '/responsive' });
      response.end();
      return;
    }
    if (request.url === '/automatic.css' || request.url === '/cross-origin.css') {
      response.writeHead(200, { 'content-type': 'text/css' });
      response.end(automaticStyles);
      return;
    }
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(
      request.url === '/about'
        ? aboutPage
        : request.url === '/aliases'
          ? aliasesPage
          : request.url === '/kontakt/'
            ? contactPage
            : request.url === '/responsive'
              ? responsivePage
              : request.url === '/desktop-only'
                ? desktopOnlyPage
                : request.url === '/mobile-only'
                  ? mobileOnlyPage
                  : request.url === '/automatic'
                    ? automaticPage(origin.replace('127.0.0.1', 'localhost'))
                    : homePage,
    );
  });

const listenAsync = async (fixture: Server): Promise<string> => {
  await new Promise<void>((resolve) => fixture.listen(0, '127.0.0.1', resolve));
  const address = fixture.address();
  if (!address || typeof address === 'string') throw new Error('Expected a TCP fixture server.');
  return `http://127.0.0.1:${address.port}`;
};

const closeAsync = async (fixture: Server): Promise<void> =>
  new Promise<void>((resolve, reject) =>
    fixture.close((error) => (error ? reject(error) : resolve())),
  );

const chromiumLaunchArguments = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-crash-reporter',
  '--single-process',
] as const;

const homePage =
  '<!doctype html><html><head><style>.grid { display: grid; grid-template-columns: repeat(3, 1fr); }.hidden { display: none; }</style></head><body><nav><a href="/about">About</a></nav><section class="grid"><article>One <span style="color: red">red</span></article><article class="hidden">Hidden</article><article>Three</article><img src="/hero.png" alt="Fixture hero"></section></body></html>';

const aboutPage = '<!doctype html><html><body><main>About page</main></body></html>';
const aliasesPage =
  '<!doctype html><html><body><a href="/kontakt">Contact</a><a href="/kontakt/">Contact canonical</a></body></html>';
const contactPage =
  '<!doctype html><html><body><main style="color:red">Contact page</main><img src="/contact.png" alt="Contact"></body></html>';
const responsivePage = `<!doctype html><html><body><script>document.write(window.innerWidth > 600 ? '<a href="/desktop-only">Desktop only</a>' : '<a href="/mobile-only">Mobile only</a>');</script></body></html>`;
const automaticPage = (crossOriginStylesheetUrl: string): string =>
  `<!doctype html><html><head><style>.responsive-grid { display: grid; grid-template-columns: 1fr; } @media (max-width: 600px) { .mobile { display: block; } } @supports (display: grid) { @media (min-width: 601px) { .desktop { display: block; } .responsive-grid { grid-template-columns: repeat(2, 1fr); } } } @media (min-width: 900px) { .responsive-grid { grid-template-columns: repeat(3, 1fr); } } @container (width > 20rem) { .container-only { display: grid; } }</style><link rel="stylesheet" href="/automatic.css"><link rel="stylesheet" href="${crossOriginStylesheetUrl}/cross-origin.css"></head><body><script>document.write(window.innerWidth > 600 ? '<a href="/desktop-only">Desktop only</a>' : '<a href="/mobile-only">Mobile only</a>');</script><section class="responsive-grid"><article>One</article><article>Two</article><article>Three</article></section></body></html>`;
const automaticStyles = '@media (min-width: 900px) { .wide { display: grid; } }';
const desktopOnlyPage = '<!doctype html><html><body><main>Desktop page</main></body></html>';
const mobileOnlyPage = '<!doctype html><html><body><main>Mobile page</main></body></html>';
