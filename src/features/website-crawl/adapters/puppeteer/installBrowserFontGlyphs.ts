import type { WebsiteFontGlyphObservation } from '@ankhorage/contracts/website';

declare global {
  var __ankhorageScraperExtractFontGlyphs: (
    element: Element,
  ) => readonly WebsiteFontGlyphObservation[];
}

/*** Install visible text and generated-content glyph extraction in the browser context. */
export const installBrowserFontGlyphs = (): void => {
  const isVisible = (style: CSSStyleDeclaration): boolean =>
    style.display !== 'none' &&
    style.visibility !== 'hidden' &&
    Number(style.opacity) > 0 &&
    Number.parseFloat(style.fontSize) > 0 &&
    style.color !== 'transparent' &&
    !/^rgba\([^)]*,\s*0\)$/.test(style.color);
  // prettier-ignore
  const observation = (element: Element, glyph: string, pseudo: WebsiteFontGlyphObservation['pseudo'], style: CSSStyleDeclaration): WebsiteFontGlyphObservation => ({ color: style.color, fontFamily: style.fontFamily, fontSize: style.fontSize, fontSource: { status: 'absent' }, fontStyle: style.fontStyle, fontWeight: style.fontWeight, glyph, pseudo, sourceRef: globalThis.__ankhorageScraperElementPath(element) });
  const textGlyphs = (element: Element, style: CSSStyleDeclaration) =>
    [...element.childNodes]
      .filter((node): node is Text => node.nodeType === Node.TEXT_NODE)
      .flatMap((node) =>
        [...node.data].flatMap((glyph, index) => {
          if (/^\s$/u.test(glyph)) return [];
          const start = [...node.data].slice(0, index).join('').length;
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, start + glyph.length);
          const painted = [...range.getClientRects()].some(
            (rect) => rect.width > 0 && rect.height > 0,
          );
          return painted ? [observation(element, glyph, null, style)] : [];
        }),
      );
  const pseudoContent = (content: string): readonly string[] => {
    const quoted = /^(['"])([\s\S]*)\1$/u.exec(content)?.[2];
    if (quoted === undefined) return [];
    const decoded = quoted.replace(/\\([0-9a-f]{1,6}\s?|[\s\S])/giu, (_match, value: string) => {
      const hex = value.trim();
      return /^[0-9a-f]{1,6}$/iu.test(hex) ? String.fromCodePoint(Number.parseInt(hex, 16)) : value;
    });
    return [...decoded].filter((glyph) => !/^\s$/u.test(glyph));
  };
  // prettier-ignore
  const pseudoGlyphs = (element: Element) => (['::before', '::after'] as const).flatMap((pseudo) => { const style = getComputedStyle(element, pseudo); return isVisible(style) ? pseudoContent(style.content).map((glyph) => observation(element, glyph, pseudo, style)) : []; });
  globalThis.__ankhorageScraperExtractFontGlyphs = (element) => {
    const style = getComputedStyle(element);
    return isVisible(style) ? [...textGlyphs(element, style), ...pseudoGlyphs(element)] : [];
  };
};
