import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, expect, test } from 'bun:test';

import type { WebsiteAuthoredValue } from '@ankhorage/contracts/website';

import type { ElementObservation } from '../../../../types/public.js';

import { createPuppeteerCapturePage } from './createPuppeteerCapturePage.js';

const body = `<style>
  :root{--unit:50%;--width:var(--unit);--grow:1;--shrink:0}
  .cols{--basis:calc(var(--unit) - 1rem)}
  .col{width:var(--width);flex-grow:var(--grow);flex-shrink:var(--shrink);flex-basis:var(--basis)}
  .flexcol{flex:var(--grow) var(--shrink) var(--basis)}
  .twovalues{flex:var(--grow) var(--basis)}
  .card{width:var(--card-width,var(--width))}
  .card.local{--card-width:75%}
  .resp{width:var(--resp)}
  :root{--resp:100%}
  @media (min-width:700px){:root{--resp:33%}}
  .cond{width:var(--width);--width:25%}
  @media (min-width:5000px){.cond{--width:1%}}
  .missing{width:var(--nope)}
  .fallback{width:var(--nope,40%)}
  .loop{--a:var(--b);--b:var(--a);width:var(--a)}
  .registered{width:var(--typed)}
  @property --typed{syntax:'<percentage>';inherits:true;initial-value:10%}
  .cq{--cq:9%;width:var(--cq)}
  @container (min-width:10px){.cq{--cq:5%}}
</style>
<div class="cols"><div class="col" id="col"></div><div class="flexcol" id="flexcol"></div><div class="twovalues" id="twovalues"></div></div>
<div class="card" id="card"></div><div class="card local" id="local"></div>
<div class="resp" id="resp"></div><div class="cond" id="cond"></div>
<div class="missing" id="missing"></div><div class="fallback" id="fallback"></div>
<div class="loop" id="loop"></div><div class="registered" id="registered"></div>
<div class="cq" id="cq"></div>
<div id="inline" style="--w:20%;width:var(--w)"></div>`;

const server = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html' });
  response.end(`<!doctype html><html><head></head><body style="margin:0">${body}</body></html>`);
});

let origin = '';
beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

const captureAsync = async (
  width: number,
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
      url: origin,
      viewport: { height: 800, id: `w${width}`, width },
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

const resolved = (
  value: string,
  resolvedValue: string,
  resolvedCondition: null | string = null,
): WebsiteAuthoredValue => ({
  condition: null,
  resolved: { condition: resolvedCondition, status: 'resolved', value: resolvedValue },
  status: 'authored',
  value,
});
const unresolved = (value: string): WebsiteAuthoredValue => ({
  condition: null,
  resolved: { status: 'unknown' },
  status: 'authored',
  value,
});

test('resolves inherited and nested custom properties while keeping literals and percentages', async () => {
  const at = await captureAsync(1000);
  expect(at('col').layout).toMatchObject({
    flexBasis: resolved('var(--basis)', 'calc(50% - 1rem)'),
    flexGrow: resolved('var(--grow)', '1'),
    flexShrink: resolved('var(--shrink)', '0'),
    width: resolved('var(--width)', '50%'),
  });
  // No capture pixel leaks into the resolved value.
  expect(JSON.stringify(at('col').layout)).not.toContain('1000');
});

test('resolves the three-value flex shorthand per longhand and leaves ambiguous shorthands unknown', async () => {
  const at = await captureAsync(1000);
  expect(at('flexcol').layout).toMatchObject({
    flexBasis: resolved('var(--basis)', 'calc(50% - 1rem)'),
    flexGrow: resolved('var(--grow)', '1'),
    flexShrink: resolved('var(--shrink)', '0'),
  });
  expect(at('twovalues').layout.flexGrow).toEqual({ status: 'unknown' });
});

test('uses fallbacks only for undeclared properties and prefers a nearer declaration', async () => {
  const at = await captureAsync(1000);
  expect(at('card').layout.width).toEqual(resolved('var(--card-width,var(--width))', '50%'));
  expect(at('local').layout.width).toEqual(resolved('var(--card-width,var(--width))', '75%'));
  expect(at('fallback').layout.width).toEqual(resolved('var(--nope,40%)', '40%'));
  expect(at('inline').layout.width).toEqual(resolved('var(--w)', '20%'));
});

test('carries the condition of a responsive custom property and never presents it as unconditional', async () => {
  const wide = await captureAsync(1000);
  expect(wide('resp').layout.width).toEqual(
    resolved('var(--resp)', '33%', '@media (min-width: 700px)'),
  );
  const narrow = await captureAsync(500);
  expect(narrow('resp').layout.width).toEqual(resolved('var(--resp)', '100%'));
  expect(wide('cond').layout.width).toEqual(resolved('var(--width)', '25%'));
});

test('keeps unresolvable references unknown', async () => {
  const at = await captureAsync(1000);
  expect(at('missing').layout.width).toEqual(unresolved('var(--nope)'));
  expect(at('loop').layout.width).toEqual(unresolved('var(--a)'));
  // Registered properties carry syntax and inheritance rules that are not modeled.
  expect(at('registered').layout.width).toEqual(unresolved('var(--typed)'));
  // A container query that might override the custom property cannot be decided.
  expect(at('cq').layout.width).toEqual(unresolved('var(--cq)'));
});
