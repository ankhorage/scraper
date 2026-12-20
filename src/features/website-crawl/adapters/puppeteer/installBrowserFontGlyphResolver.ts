import type { WebsiteFontGlyphObservation } from '@ankhorage/contracts/website';

declare global {
  var __ankhorageScraperResolveFontGlyphSource: (
    glyph: string,
    style: CSSStyleDeclaration,
  ) => WebsiteFontGlyphObservation['fontSource'];
}

/*** Install the single-source proof required before associating a glyph with a font asset. */
export const installBrowserFontGlyphResolver = (): void => {
  let fontFaces: readonly CSSFontFaceRule[] | undefined;
  let loadedFontResources: ReadonlySet<string> | undefined;
  const normalize = (value: string) =>
    value
      .trim()
      .replace(/^(['"])(.*)\1$/u, '$2')
      .toLowerCase();
  const matches = (rule: CSSFontFaceRule, style: CSSStyleDeclaration) =>
    normalize(rule.style.fontFamily) === normalize(style.fontFamily.split(',')[0] ?? '') &&
    rule.style.fontStyle === style.fontStyle &&
    rule.style.fontWeight === style.fontWeight;
  const unresolved = (message: string): WebsiteFontGlyphObservation['fontSource'] => ({
    missing: { code: 'font-source-unresolved', message },
    status: 'unresolved',
  });
  const readFontFaces = () => (fontFaces ??= globalThis.__ankhorageScraperFontFaces());
  const readLoadedFontResources = () =>
    (loadedFontResources ??= globalThis.__ankhorageScraperLoadedFontResourceUrls());
  globalThis.__ankhorageScraperResolveFontGlyphSource = (glyph, style) => {
    const matched = readFontFaces().filter((rule) => matches(rule, style));
    if (matched.length === 0) return { status: 'absent' };
    const [family] = style.fontFamily.split(',');
    if (
      !family ||
      !document.fonts.check(
        `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${family}`,
        glyph,
      )
    ) {
      return unresolved('The matching font face was not loaded for the observed glyph.');
    }
    const loaded = [
      ...new Set(
        matched
          .flatMap(globalThis.__ankhorageScraperFontSourceUrls)
          .filter((url) => readLoadedFontResources().has(url)),
      ),
    ];
    if (loaded.length !== 1 || loaded[0] === undefined) {
      return unresolved('The observed font face did not identify one loaded font resource.');
    }
    const mediaId = globalThis.__ankhorageScraperFontAssetReferences?.[loaded[0]];
    return mediaId === undefined
      ? unresolved('The loaded font resource was not retained as a canonical media asset.')
      : { asset: { mediaId }, status: 'verified' };
  };
};
