import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, expect, test } from 'bun:test';

import type { WebsiteAuthoredBorder } from '@ankhorage/contracts/website';

import { createPuppeteerCapturePage } from './createPuppeteerCapturePage.js';

const body = `<style>
  :root{--logical-width:2px;--logical-style:solid;--logical-color:#d9333a}
  .logical-horizontal{border-block-start:var(--logical-width) var(--logical-style) var(--logical-color);border-block-end:3px solid #112233;border-inline-start:4px solid #445566;border-inline-end:5px solid #778899}
  .logical-vertical{writing-mode:vertical-rl;direction:rtl;border-block-start:var(--logical-width) var(--logical-style) var(--logical-color);border-block-end:3px solid #112233;border-inline-start:4px solid #445566;border-inline-end:5px solid #778899}
  .logical-cascade{border-top:1px solid #111111;border-block-start:var(--logical-width) var(--logical-style) var(--logical-color)}
</style><div class="logical-horizontal" id="logical-horizontal"></div><div class="logical-vertical" id="logical-vertical"></div><div class="logical-cascade" id="logical-cascade"></div>`;
const server = createServer((_, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<!doctype html><body>${body}</body>`);
});
let origin = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(
  async () =>
    new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    ),
);

/*** Captures the authored divider evidence for one logical-border fixture element. */
const captureDividerAsync = async (id: string) => {
  const capture = await createPuppeteerCapturePage({
    allowPrivateHostsForTests: true,
    launchArguments: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    const page = await capture.capturePageAsync({
      isNavigationAllowedAsync: () => Promise.resolve(true),
      maxBytes: 100_000,
      origin,
      timeoutMs: 10_000,
      url: origin,
      viewport: { height: 800, id: 'logical-borders', width: 1000 },
    });
    const element = page.elements.find((candidate) => candidate.attributes.id === id);
    if (!element) throw new Error(`Missing fixture element ${id}`);
    return element.authored.divider.sides;
  } finally {
    await capture.closeAsync();
  }
};
const authored = (value: string) => ({ condition: null, status: 'authored' as const, value });
const variableBorder: WebsiteAuthoredBorder = {
  color: {
    ...authored('var(--logical-width) var(--logical-style) var(--logical-color)'),
    resolved: { condition: null, status: 'resolved', value: 'rgb(217, 51, 58)' },
  },
  style: {
    ...authored('var(--logical-width) var(--logical-style) var(--logical-color)'),
    resolved: { condition: null, status: 'resolved', value: 'solid' },
  },
  width: {
    ...authored('var(--logical-width) var(--logical-style) var(--logical-color)'),
    resolved: { condition: null, status: 'resolved', value: '2px' },
  },
};

test('resolves authored logical border shorthands to physical sides and preserves cascade order', async () => {
  const horizontal = await captureDividerAsync('logical-horizontal');
  expect(horizontal).toMatchObject({
    bottom: {
      color: authored('rgb(17, 34, 51)'),
      style: authored('solid'),
      width: authored('3px'),
    },
    left: { color: authored('rgb(68, 85, 102)'), style: authored('solid'), width: authored('4px') },
    right: {
      color: authored('rgb(119, 136, 153)'),
      style: authored('solid'),
      width: authored('5px'),
    },
    top: variableBorder,
  });
  const vertical = await captureDividerAsync('logical-vertical');
  expect(vertical).toMatchObject({
    bottom: {
      color: authored('rgb(68, 85, 102)'),
      style: authored('solid'),
      width: authored('4px'),
    },
    left: { color: authored('rgb(17, 34, 51)'), style: authored('solid'), width: authored('3px') },
    right: variableBorder,
    top: {
      color: authored('rgb(119, 136, 153)'),
      style: authored('solid'),
      width: authored('5px'),
    },
  });
  const cascade = await captureDividerAsync('logical-cascade');
  expect(cascade).toMatchObject({
    top: variableBorder,
  });
});
