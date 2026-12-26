import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, expect, test } from 'bun:test';

import { createPuppeteerCapturePage } from './createPuppeteerCapturePage.js';

const style = `<style>
  #class,#attribute,#compound,#nested,#negated,#same,#typed,#surface{color:#111111}
  .dark{color:#eeeeee}
</style>`;

const fixtures = new Map(
  Object.entries({
    attribute: '[data-theme=night]{color:#eeeeee}',
    class: '',
    compound: '.title.alternate{color:#eeeeee}',
    negated: 'p:not(.plain){color:#eeeeee}',
    nested: '#nested{&.alternate{color:#eeeeee}}',
    same: '.other{color:#111111}',
    typed: 'a.alternate{color:#eeeeee}',
  }),
);

const server = createServer((request, response) => {
  const id = (request.url ?? '/').slice(1);
  const own =
    id === 'class' ? style : style.replace('.dark{color:#eeeeee}', fixtures.get(id) ?? '');
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(
    `<!doctype html><html><head>${own}</head><body><p id="${id}" class="plain">a</p></body></html>`,
  );
});

let origin = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test('never proves invariant while a class or attribute rule could reach the element', async () => {
  const redefinition = { reason: 'redefinition', status: 'unproven' } as const;
  const invariant = { status: 'invariant' } as const;
  const expected = {
    attribute: redefinition,
    class: redefinition,
    compound: redefinition,
    negated: redefinition,
    nested: redefinition,
    same: invariant,
    typed: invariant,
  };
  const capture = await createPuppeteerCapturePage({
    allowPrivateHostsForTests: true,
    launchArguments: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    for (const [id, scheme] of Object.entries(expected)) {
      const page = await capture.capturePageAsync({
        isNavigationAllowedAsync: () => Promise.resolve(true),
        maxBytes: 100_000,
        origin,
        timeoutMs: 10_000,
        url: `${origin}/${id}`,
        viewport: { height: 800, id: 'desktop', width: 1000 },
      });
      const element = page.elements.find((candidate) => candidate.attributes.id === id);
      expect({ id, foreground: element?.authored.foreground }).toMatchObject({
        id,
        foreground: { scheme },
      });
    }
  } finally {
    await capture.closeAsync();
  }
}, 60_000);
