import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, expect, test } from 'bun:test';

import type { ElementObservation } from '../../../../types/public.js';

import { createPuppeteerCapturePage } from './createPuppeteerCapturePage.js';

const style = `<style>
  :root{color-scheme:light dark;--fixed:#112233;--media:#112233;--class:#112233;--named:#112233;
    --same:#112233;--alias:var(--media);--transitioned:#112233}
  @media (prefers-color-scheme: dark){:root{--media:#ddeeff;--same:#112233}}
  :root.dark{--class:#ddeeff}
  [data-theme=night]{--named:#ddeeff}
  #a{color:var(--fixed)} #b{color:var(--media)} #c{color:var(--class)} #d{color:var(--named)}
  #e{color:light-dark(#111111,#eeeeee)} #f{color:CanvasText} #literal-media{color:#111111}
  @media (prefers-color-scheme: dark){#literal-media{color:#eeeeee}}
  .dark #ancestor{color:#eeeeee} #ancestor{color:#111111}
  #fixed-ancestor{color:var(--fixed)} .dark #fixed-ancestor{color:#eeeeee}
  #same{color:var(--same)} #light-only{color-scheme:light;color:light-dark(#111111,#eeeeee)}
  #alias{color:var(--alias)} #fallback{color:var(--missing,var(--media))}
  #fixed-fallback{color:var(--missing,#111111)}
  #hovered{color:#111111} #hovered:hover{color:#ff0000}
  @media print{#printed{color:#000000}} #printed{color:#111111}
  #moving{color:light-dark(#111111,#eeeeee);transition:color 10s}
  #surface{background-color:var(--fixed);border-top:1px solid var(--media)}
  .dark #panel{background-color:#000000} #panel{background-color:#ffffff}
</style>`;
const ids = [
  ...['a', 'b', 'c', 'd', 'e', 'f', 'literal-media', 'ancestor', 'fixed-ancestor', 'same'],
  ...['light-only', 'alias', 'fallback', 'fixed-fallback', 'hovered', 'printed', 'moving'],
  'surface',
];
const body = `${ids.map((id) => `<p id="${id}" class="${id}">a</p>`).join('')}<section id="surface" class="surface"><p id="panel" class="panel">a</p></section>`;

const server = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<!doctype html><html><head>${style}</head><body>${body}</body></html>`);
});

let origin = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

const captureElementsAsync = async (): Promise<(id: string) => ElementObservation['authored']> => {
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
      url: `${origin}/`,
      viewport: { height: 800, id: 'desktop', width: 1000 },
    });
    return (id) => {
      const element = page.elements.find((candidate) => candidate.attributes.id === id);
      if (!element) throw new Error(`Missing fixture element ${id}`);
      return element.authored;
    };
  } finally {
    await capture.closeAsync();
  }
};

test('judges each authored color by evidence about its own declaration', async () => {
  const at = await captureElementsAsync();
  const invariant = { status: 'invariant' } as const;
  const dependent = { status: 'dependent' } as const;
  const redefinition = { reason: 'redefinition', status: 'unproven' } as const;
  const expected = {
    a: invariant,
    alias: dependent,
    ancestor: redefinition,
    b: dependent,
    c: redefinition,
    d: redefinition,
    e: dependent,
    f: dependent,
    fallback: dependent,
    'fixed-ancestor': redefinition,
    'fixed-fallback': invariant,
    hovered: invariant,
    'light-only': invariant,
    'literal-media': dependent,
    moving: dependent,
    printed: invariant,
    same: invariant,
  };
  for (const [id, scheme] of Object.entries(expected)) {
    expect({ id, foreground: at(id).foreground }).toMatchObject({ id, foreground: { scheme } });
  }
  expect(at('surface').background).toMatchObject({
    scheme: {
      observed: { context: 'computed', dark: 'rgb(17, 34, 51)', light: 'rgb(17, 34, 51)' },
    },
  });
  expect(at('surface').divider.sides?.top?.color).toMatchObject({
    scheme: {
      observed: { context: 'computed', dark: 'rgb(221, 238, 255)', light: 'rgb(17, 34, 51)' },
    },
  });
  expect(at('panel').background).toMatchObject({
    scheme: {
      observed: { context: 'computed', dark: 'rgb(255, 255, 255)', light: 'rgb(255, 255, 255)' },
    },
  });
  expect(at('b').foreground).toMatchObject({
    scheme: {
      observed: { context: 'computed', dark: 'rgb(221, 238, 255)', light: 'rgb(17, 34, 51)' },
    },
  });
  expect(at('b').colorScheme.emulated).toBe('light');
});
