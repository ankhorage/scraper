import type { WebsiteFontGlyphObservation } from '@ankhorage/contracts/website';

declare global {
  var __ankhorageScraperExtractFontGlyphs: (
    element: Element,
  ) => readonly WebsiteFontGlyphObservation[];
  var __ankhorageScraperResolveFontGlyphSource: (
    glyph: string,
    style: CSSStyleDeclaration,
  ) => WebsiteFontGlyphObservation['fontSource'];
}

/*** Install visible text and generated-content glyph extraction in the browser context. */
export const installBrowserFontGlyphs = (): void => {
  const visible = (style: CSSStyleDeclaration) =>
    style.display !== 'none' &&
    style.visibility !== 'hidden' &&
    Number(style.opacity) > 0 &&
    Number.parseFloat(style.fontSize) > 0 &&
    style.color !== 'transparent' &&
    !/^rgba\([^)]*,\s*0\)$/.test(style.color);
  // prettier-ignore
  const observation = (element: Element, glyph: string, pseudo: WebsiteFontGlyphObservation['pseudo'], style: CSSStyleDeclaration): WebsiteFontGlyphObservation => ({ color: style.color, fontFamily: style.fontFamily, fontSize: style.fontSize, fontSource: globalThis.__ankhorageScraperResolveFontGlyphSource(glyph, style), fontStyle: style.fontStyle, fontWeight: style.fontWeight, glyph, pseudo, sourceRef: globalThis.__ankhorageScraperElementPath(element) });
  const text = (element: Element, style: CSSStyleDeclaration) =>
    [...element.childNodes]
      .filter((node): node is Text => node.nodeType === Node.TEXT_NODE)
      .flatMap((node) =>
        [...node.data].flatMap((glyph, index) => {
          if (/^\s$/u.test(glyph)) return [];
          const range = document.createRange();
          const start = [...node.data].slice(0, index).join('').length;
          range.setStart(node, start);
          range.setEnd(node, start + glyph.length);
          return [...range.getClientRects()].some((rect) => rect.width > 0 && rect.height > 0)
            ? [observation(element, glyph, null, style)]
            : [];
        }),
      );
  const pseudo = (element: Element) =>
    (['::before', '::after'] as const).flatMap((kind) => {
      const style = getComputedStyle(element, kind);
      const content = /^(['"])([\s\S]*)\1$/u.exec(style.content)?.[2];
      return visible(style) && content !== undefined
        ? [...content]
            .filter((glyph) => !/^\s$/u.test(glyph))
            .map((glyph) => observation(element, glyph, kind, style))
        : [];
    });
  globalThis.__ankhorageScraperExtractFontGlyphs = (element) => {
    const style = getComputedStyle(element);
    return visible(style) ? [...text(element, style), ...pseudo(element)] : [];
  };
};
