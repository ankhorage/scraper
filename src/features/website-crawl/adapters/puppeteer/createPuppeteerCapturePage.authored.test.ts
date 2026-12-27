import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, expect, test } from 'bun:test';

import type { WebsiteAuthoredValue } from '@ankhorage/contracts/website';

import type { ElementObservation } from '../../../../types/public.js';

import { createPuppeteerCapturePage } from './createPuppeteerCapturePage.js';

const layoutBody = `<style>
  body{margin:0}
  @layer base{.card{width:10px}}
  .card{width:50%}
  .row{display:flex;gap:12px}
  .grid{display:grid;grid-template-columns:1fr 2fr}
  @media (max-width:600px){.grid{grid-template-columns:1fr}}
  .row>.col{flex:1 1 0%}
  .col.wide{flex:2}
  .col.fixed{flex-basis:var(--basis)}
  #important{width:300px}
  .important{width:100px !important}
  .resp{width:100%}
  @media (min-width:700px){.resp{width:33%}}
  @media (min-width:5000px){.never{width:1px}}
  .never{width:2px}
  .cq{width:9px}
  @container (min-width:10px){.cq{width:7px}}
  .fit{aspect-ratio:16/9;object-fit:cover;object-position:50% 20%}
  .fluid{width:clamp(1rem,4vw,3rem)}
  .nested{display:block}
  .nested{& .inner{width:42px}}
  #a{background:#ff0000}
  #b{background-color:var(--brand)}
  #c{background-color:rgb(255,0,0)}
  #d{background:inherit}
  #e{background-image:linear-gradient(red,blue)}
  #t{background-color:transparent}
  :root{--divider-color:rgb(217, 51, 58)}
  .divider{border:1px solid rgb(217, 51, 58);border-top-color:var(--divider-color);border-right:3px dashed rgb(0, 0, 255)}
  @media (min-width:700px){.divider{border-top-width:2px}}
  .icon::before{color:rgb(217, 51, 58);content:'\\f3cd';font-family:'Test Icon';font-size:20px;font-style:normal;font-weight:900}
  .direct-icon{color:rgb(217, 51, 58);font-family:'Test Icon';font-size:20px;font-style:normal;font-weight:900}
  :root{--brand:#ff0000}
  .themed{color-scheme:dark}
  @media (prefers-color-scheme:dark){#dark-only{background-color:#000}}
</style>
<div class="card" id="card"></div>
<div class="grid" id="grid"></div>
<div class="row" id="row"><div class="col" id="col"></div><div class="col wide" id="wide"></div><div class="col fixed" id="fixed"></div></div>
<div id="important" class="important"></div>
<div class="resp" id="resp"></div>
<div class="never" id="never"></div>
<div class="cq" id="cq"></div>
<img class="fit" id="fit" alt="">
<div class="fluid" id="fluid"></div>
<div class="nested"><div class="inner" id="inner"></div></div>
<div style="width:20px" class="card" id="inline"></div>
<div style="width:20px !important" class="important" id="inline-important"></div>
<div class="a" id="a"></div><div class="b" id="b"></div><div class="c" id="c"></div>
<div class="d" id="d"></div><div class="e" id="e"></div><div class="t" id="t"></div><div id="none"></div>
<div class="divider" id="divider"></div><i class="icon" id="icon" aria-hidden="true"></i>
<span class="direct-icon" id="direct-icon">★</span>
<div class="themed" id="themed"></div><div class="dark-only" id="dark-only"></div>`;

const fontFaceCss = `/* latin */\n@font-face{font-family:'Test';font-style:normal;font-weight:400;src:url(https://fonts.example.test/t.woff2) format('woff2');unicode-range:U+0000-00FF}`;

const secondary = createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'text/css' });
  response.end(request.url === '/fonts.css' ? fontFaceCss : '.hidden-rule{width:5px}');
});

const primary = createServer((request, response) => {
  const crossOrigin = request.url === '/cross' || request.url === '/cross-fonts';
  const sheet = request.url === '/cross-fonts' ? 'fonts.css' : 'x.css';
  const head = crossOrigin
    ? `<link rel="stylesheet" href="http://127.0.0.1:${(secondary.address() as AddressInfo).port}/${sheet}"><style>.own{width:10px}</style>`
    : '';
  const body = crossOrigin
    ? '<div class="own" id="own"></div><div style="width:1px !important" id="pinned"></div><div id="bare"></div>'
    : layoutBody;
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<!doctype html><html><head>${head}</head><body>${body}</body></html>`);
});

const listenAsync = async (server: typeof primary): Promise<string> => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};
const closeAsync = async (server: typeof primary): Promise<void> =>
  new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );

let origin = '';

beforeAll(async () => {
  await listenAsync(secondary);
  origin = await listenAsync(primary);
});
afterAll(async () => {
  await closeAsync(primary);
  await closeAsync(secondary);
});

const captureElementsAsync = async (
  path: string,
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
      url: `${origin}${path}`,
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

const authored = (value: string, condition: null | string = null) =>
  ({ condition, status: 'authored', value }) as const satisfies WebsiteAuthoredValue;

test('resolves the effective cascade for authored widths, flex, aspect, fit, and responsive conditions', async () => {
  const at = await captureElementsAsync('/layout', 1000);

  // Unlayered declarations beat layered ones; the layer must not leak its own value.
  expect(at('card').layout.width).toEqual(authored('50%'));
  expect(at('card').layout.flexGrow).toEqual({ status: 'unknown' });
  expect(at('card').layout.height).toEqual({ status: 'unknown' });
  expect(at('card').layout.maxWidth).toEqual({ status: 'unknown' });
  expect(at('card').layout.minWidth).toEqual({ status: 'unknown' });

  // Shorthand `flex` expands to authored basis/grow/shrink; the later equal-specificity rule wins.
  expect(at('col').layout).toMatchObject({
    flexBasis: authored('0%'),
    flexGrow: authored('1'),
    flexShrink: authored('1'),
  });
  expect(at('wide').layout).toMatchObject({ flexBasis: authored('0%'), flexGrow: authored('2') });
  expect(at('col').layout.gap).toEqual({ status: 'unknown' });
  expect(at('fixed').layout.flexBasis).toEqual({
    condition: null,
    resolved: { status: 'unknown' },
    status: 'authored',
    value: 'var(--basis)',
  });

  // Gap and grid tracks are authored on their container, not on the items.
  expect(at('row').layout.gap).toEqual(authored('12px'));
  expect(at('wide').layout.gap).toEqual({ status: 'unknown' });
  expect(at('grid').layout.gridTemplateColumns).toEqual(authored('1fr 2fr'));

  // Importance and inline style order beat selector specificity.
  expect(at('important').layout.width).toEqual(authored('100px'));
  expect(at('inline').layout.width).toEqual(authored('20px'));
  expect(at('inline-important').layout.width).toEqual(authored('20px'));

  // A matching media declaration is reported with its condition and replaces the base one.
  expect(at('resp').layout.width).toEqual(authored('33%', '@media (min-width: 700px)'));
  expect(at('never').layout.width).toEqual(authored('2px'));

  expect(at('fit').layout).toMatchObject({
    aspectRatio: authored('16 / 9'),
    objectFit: authored('cover'),
    objectPosition: authored('50% 20%'),
  });
  expect(at('fluid').layout.width).toEqual(authored('clamp(1rem, 4vw, 3rem)'));

  // Selectors written with CSS nesting resolve like their flattened form.
  expect(at('inner').layout.width).toEqual(authored('42px'));

  // A container-query rule that might outrank the base rule cannot be decided: unknown, not guessed.
  expect(at('cq').layout.width).toEqual({ status: 'unknown' });
});

test('reports the base declaration when a responsive declaration does not apply to the viewport', async () => {
  const at = await captureElementsAsync('/layout', 500);
  expect(at('resp').layout.width).toEqual(authored('100%'));
  expect(at('grid').layout.gridTemplateColumns).toEqual(
    authored('1fr', '@media (max-width: 600px)'),
  );
});

test('retains effective authored divider evidence for each physical side', async () => {
  const at = await captureElementsAsync('/layout', 1000);
  const scheme = { status: 'invariant' } as const;
  expect(at('divider').divider.sides).toMatchObject({
    bottom: {
      color: { ...authored('rgb(217, 51, 58)'), scheme },
      style: authored('solid'),
      width: authored('1px'),
    },
    left: {
      color: { ...authored('rgb(217, 51, 58)'), scheme },
      style: authored('solid'),
      width: authored('1px'),
    },
    right: {
      color: { ...authored('rgb(0, 0, 255)'), scheme },
      style: authored('dashed'),
      width: authored('3px'),
    },
    top: {
      color: {
        condition: null,
        resolved: { condition: null, status: 'resolved', value: 'rgb(217, 51, 58)' },
        status: 'authored',
        value: 'var(--divider-color)',
        scheme,
      },
      style: authored('solid'),
      width: authored('2px', '@media (min-width: 700px)'),
    },
  });
});

test('retains visible pseudo glyph literals and computed typography without inventing a font source', async () => {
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
      url: `${origin}/layout`,
      viewport: { height: 800, id: 'desktop', width: 1000 },
    });
    const icon = page.elements.find((element) => element.attributes.id === 'icon');
    const directIcon = page.elements.find((element) => element.attributes.id === 'direct-icon');
    if (!icon || !directIcon) throw new Error('Missing font glyph fixture elements.');
    expect(icon.glyphs).toEqual([
      {
        color: 'rgb(217, 51, 58)',
        fontFamily: '"Test Icon"',
        fontSize: '20px',
        fontSource: { status: 'absent' },
        fontStyle: 'normal',
        fontWeight: '900',
        glyph: '',
        pseudo: '::before',
        sourceRef: icon.id,
      },
    ]);
    expect(directIcon.glyphs).toEqual([
      {
        color: 'rgb(217, 51, 58)',
        fontFamily: '"Test Icon"',
        fontSize: '20px',
        fontSource: { status: 'absent' },
        fontStyle: 'normal',
        fontWeight: '900',
        glyph: '★',
        pseudo: null,
        sourceRef: directIcon.id,
      },
    ]);
  } finally {
    await capture.closeAsync();
  }
});

test('never serializes measured pixels as authored values', async () => {
  const at = await captureElementsAsync('/layout', 1000);
  // `none` has a measured width but no authored one.
  expect(at('none').layout.width).toEqual({ status: 'unknown' });
  expect(at('none').layout.height).toEqual({ status: 'unknown' });
});

test('states each node background origin and retains its observed scheme colors', async () => {
  const at = await captureElementsAsync('/layout', 1000);
  const scheme = { status: 'invariant' } as const;
  expect(at('a').background).toMatchObject({ kind: 'explicit', value: 'rgb(255, 0, 0)', scheme });
  expect(at('b').background).toMatchObject({
    declaration: {
      condition: null,
      resolved: { condition: null, status: 'resolved', value: '#ff0000' },
      status: 'authored',
      value: 'var(--brand)',
    },
    kind: 'theme',
    reference: '--brand',
    scheme,
  });
  expect(at('c').background).toMatchObject({ kind: 'explicit', value: 'rgb(255, 0, 0)', scheme });
  expect(at('t').background).toEqual({ kind: 'transparent' });
  expect(at('none').background).toEqual({ kind: 'transparent' });
  // Inherited keywords and painted images are not an authored color origin.
  expect(at('d').background).toEqual({ kind: 'unknown' });
  expect(at('e').background).toEqual({ kind: 'unknown' });
});

test('records color-scheme declarations, emulation, and prefers-color-scheme variants', async () => {
  const at = await captureElementsAsync('/layout', 1000);
  expect(at('themed').colorScheme).toEqual({
    declared: authored('dark'),
    emulated: 'light',
    variants: ['dark'],
  });
  expect(at('none').colorScheme.declared).toEqual({ status: 'unknown' });
});

test('marks evidence unknown when an unreadable cross-origin stylesheet could change the cascade', async () => {
  const at = await captureElementsAsync('/cross', 1000);
  expect(at('own').layout.width).toEqual({ status: 'unknown' });
  expect(at('bare').background).toEqual({ kind: 'unknown' });
  expect(at('bare').colorScheme.variants).toBeNull();
  // Inline !important cannot be outranked by hidden author rules.
  expect(at('pinned').layout.width).toEqual(authored('1px'));
});

test('keeps authored evidence when the only unreadable cross-origin stylesheet holds font faces', async () => {
  const at = await captureElementsAsync('/cross-fonts', 1000);
  expect(at('own').layout.width).toEqual(authored('10px'));
  // Absence of a declaration is established again, and properties nobody authored stay unknown.
  expect(at('own').layout.height).toEqual({ status: 'unknown' });
  expect(at('bare').background).toEqual({ kind: 'transparent' });
  expect(at('bare').colorScheme.variants).toEqual([]);
  expect(at('pinned').layout.width).toEqual(authored('1px'));
});
