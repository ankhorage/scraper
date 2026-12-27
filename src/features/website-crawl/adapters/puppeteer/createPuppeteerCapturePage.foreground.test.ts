import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, expect, test } from 'bun:test';

import type { ElementObservation } from '../../../../types/public.js';

import { createPuppeteerCapturePage } from './createPuppeteerCapturePage.js';

const body = `<style>
  :root{--ink:#112233;--keyword:inherit}
  body{color:rgb(1,2,3)}
  #literal{color:#ff0000}
  #clear{color:transparent}
  #theme{color:var(--ink)}
  #scheme{color:light-dark(black,white)}
  #keyword{color:inherit}
  #current{color:currentColor}
  #reset{all:unset}
  @media (min-width:5000px){#never{color:red}}
  @container (min-width:10px){#contested{color:red}}
</style>
<p id="literal" class="literal">a</p><p id="clear" class="clear">a</p>
<p id="theme" class="theme">a</p><p id="scheme" class="scheme">a</p>
<p id="keyword" class="keyword">a</p><p id="current" class="current">a</p>
<p id="reset" class="reset">a</p><p id="never" class="never">a</p>
<p id="contested" class="contested">a</p><p id="plain">a</p>
<p id="inline" style="color:blue">a</p><font id="hint" color="red">a</font>`;

const hidden = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/css' });
  response.end('#plain{color:red}');
});

const server = createServer((request, response) => {
  const head =
    request.url === '/cross'
      ? `<link rel="stylesheet" href="http://127.0.0.1:${(hidden.address() as AddressInfo).port}/x.css">`
      : '';
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<!doctype html><html><head>${head}</head><body>${body}</body></html>`);
});

const listenAsync = async (target: typeof server): Promise<string> => {
  await new Promise<void>((resolve) => target.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(target.address() as AddressInfo).port}`;
};
const closeAsync = async (target: typeof server): Promise<void> =>
  new Promise<void>((resolve, reject) =>
    target.close((error) => (error ? reject(error) : resolve())),
  );

let origin = '';

beforeAll(async () => {
  await listenAsync(hidden);
  origin = await listenAsync(server);
});
afterAll(async () => {
  await closeAsync(server);
  await closeAsync(hidden);
});

const captureElementsAsync = async (
  path: string,
): Promise<(id: string) => ElementObservation['authored']> => {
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
      url: `${origin}${path}`,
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

test('states each node foreground origin and its observed scheme colors', async () => {
  const at = await captureElementsAsync('/');
  const scheme = { status: 'invariant' } as const;
  expect(at('literal').foreground).toMatchObject({
    ...{ kind: 'explicit', value: 'rgb(255, 0, 0)' },
    scheme,
  });
  expect(at('clear').foreground).toMatchObject({
    ...{ kind: 'explicit', value: 'transparent' },
    scheme,
  });
  expect(at('inline').foreground).toMatchObject({ ...{ kind: 'explicit', value: 'blue' }, scheme });
  expect(at('theme').foreground).toMatchObject({
    declaration: {
      condition: null,
      resolved: { condition: null, status: 'resolved', value: '#112233' },
      status: 'authored',
      value: 'var(--ink)',
    },
    kind: 'theme',
    reference: '--ink',
    scheme,
  });
  expect(at('scheme').foreground).toMatchObject({
    kind: 'theme',
    reference: 'light-dark(black, white)',
  });
  // An ancestor's authored color and an inapplicable rule leave no local declaration.
  const inherited = {
    kind: 'inherited',
    scheme: {
      observed: { context: 'computed', dark: 'rgb(1, 2, 3)', light: 'rgb(1, 2, 3)' },
    },
  };
  expect(at('plain').foreground).toMatchObject(inherited);
  expect(at('never').foreground).toMatchObject(inherited);
  // Local declarations that defer elsewhere, undecidable rules, and HTML hints are not proof.
  for (const id of ['keyword', 'current', 'reset', 'contested', 'hint']) {
    expect(at(id).foreground).toEqual({ kind: 'unknown' });
  }
});

test('never claims an inherited foreground when an unreadable stylesheet could declare one', async () => {
  const at = await captureElementsAsync('/cross');
  expect(at('plain').foreground).toEqual({ kind: 'unknown' });
  expect(at('literal').foreground).toEqual({ kind: 'unknown' });
  expect(at('inline').foreground).toEqual({ kind: 'unknown' });
});
