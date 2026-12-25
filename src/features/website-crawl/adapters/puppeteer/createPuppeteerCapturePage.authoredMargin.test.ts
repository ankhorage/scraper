import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, expect, test } from 'bun:test';

import { createPuppeteerCapturePage } from './createPuppeteerCapturePage.js';

const body = `<style>
  .centered{margin:0 auto;max-width:600px}
  .overridden{margin-left:12px;margin-inline-start:auto}
</style><div class="centered" id="centered"></div><div class="overridden" id="overridden"></div><div id="plain"></div>`;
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

const authored = (value: string) => ({ condition: null, status: 'authored' as const, value });
const unknown = { status: 'unknown' as const };

test('captures authored margins per side instead of their computed pixels', async () => {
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
      viewport: { height: 800, id: 'margins', width: 1000 },
    });
    const margin = (id: string) =>
      page.elements.find((candidate) => candidate.attributes.id === id)?.authored.margin;

    expect(margin('centered')).toEqual({
      bottom: authored('0px'),
      left: authored('auto'),
      right: authored('auto'),
      top: authored('0px'),
    });
    expect(margin('overridden')?.left).toEqual(authored('auto'));
    expect(margin('plain')).toEqual({
      bottom: unknown,
      left: unknown,
      right: unknown,
      top: unknown,
    });
  } finally {
    await capture.closeAsync();
  }
}, 30_000);
