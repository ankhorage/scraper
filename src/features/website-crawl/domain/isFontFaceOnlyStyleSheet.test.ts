import { expect, test } from 'bun:test';

import { isFontFaceOnlyStyleSheet } from './isFontFaceOnlyStyleSheet.js';

const face = (extra = '') => `/* latin */
@font-face {
  font-family: 'Roboto';
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url(https://fonts.example.test/a.woff2) format('woff2'), local("Roboto");
  unicode-range: U+0000-00FF, U+0131;${extra}
}
`;

test('accepts sheets that only declare font faces', () => {
  expect(isFontFaceOnlyStyleSheet(face() + face())).toBe(true);
  expect(isFontFaceOnlyStyleSheet(`@charset "utf-8";\n${face()}`)).toBe(true);
  expect(isFontFaceOnlyStyleSheet('/* nothing */')).toBe(true);
  expect(isFontFaceOnlyStyleSheet('')).toBe(true);
});

test('handles large font-only sheets without exhausting the regular-expression engine', () => {
  expect(isFontFaceOnlyStyleSheet(face().repeat(1500))).toBe(true);
});

test('rejects any rule that could style an element or load more styles', () => {
  expect(isFontFaceOnlyStyleSheet(`${face()}.a{width:1px}`)).toBe(false);
  expect(isFontFaceOnlyStyleSheet(`${face()}@media (min-width:1px){.a{width:1px}}`)).toBe(false);
  expect(isFontFaceOnlyStyleSheet(`@import url(https://x.test/a.css);${face()}`)).toBe(false);
  expect(isFontFaceOnlyStyleSheet(`${face()}@layer x{.a{width:1px}}`)).toBe(false);
  expect(isFontFaceOnlyStyleSheet('@font-face{src:url(a)}.a{width:1px}')).toBe(false);
});

test('rejects constructs where a quote or brace could hide a rule from a naive reader', () => {
  expect(isFontFaceOnlyStyleSheet(`@font-face{src:url(x')}.a{width:1px}'}`)).toBe(false);
  expect(isFontFaceOnlyStyleSheet('@font-face{font-family:a}}.a{width:1px}')).toBe(false);
  expect(isFontFaceOnlyStyleSheet('@font-face{src:foo(bar)}')).toBe(false);
  expect(isFontFaceOnlyStyleSheet('@font-face{font-family:a} @font-face{')).toBe(false);
  expect(isFontFaceOnlyStyleSheet('@font-face{font-family:\\61 }')).toBe(false);
});
