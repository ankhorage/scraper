declare global {
  var __ankhorageScraperFontAssetReferences: Readonly<Record<string, string>> | undefined;
  var __ankhorageScraperFontFaces: () => readonly CSSFontFaceRule[];
  var __ankhorageScraperFontSourceUrls: (rule: CSSFontFaceRule) => readonly string[];
  var __ankhorageScraperLoadedFontResourceUrls: () => ReadonlySet<string>;
  var __ankhorageScraperReadFontAssetUrls: () => readonly string[];
}

/*** Install readable CSS font-face and loaded-resource source evidence readers. */
export const installBrowserFontFaceReaders = (): void => {
  globalThis.__ankhorageScraperFontFaces = () =>
    [...document.styleSheets].flatMap((sheet) => {
      try {
        return [...sheet.cssRules].filter(
          (rule): rule is CSSFontFaceRule => rule instanceof CSSFontFaceRule,
        );
      } catch {
        return [];
      }
    });
  globalThis.__ankhorageScraperFontSourceUrls = (rule) =>
    [...rule.style.getPropertyValue('src').matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/giu)]
      .map((match) => match[2])
      .filter((value): value is string => value !== undefined && value.length > 0)
      .flatMap((value) => {
        try {
          return [new URL(value, rule.parentStyleSheet?.href ?? location.href).href];
        } catch {
          return [];
        }
      });
  globalThis.__ankhorageScraperLoadedFontResourceUrls = () =>
    new Set(performance.getEntriesByType('resource').map((entry) => entry.name));
  globalThis.__ankhorageScraperReadFontAssetUrls = () =>
    [
      ...new Set(
        globalThis
          .__ankhorageScraperFontFaces()
          .flatMap(globalThis.__ankhorageScraperFontSourceUrls)
          .filter((url) => globalThis.__ankhorageScraperLoadedFontResourceUrls().has(url)),
      ),
    ].sort();
};
