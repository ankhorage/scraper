const CSS_URL = /url\("((?:\\.|[^"\\])*)"\)/gu;

/*** Reads the fetchable image addresses of one computed `background-image` value, in layer order. */
export const readBackgroundImageUrls = (backgroundImage: string): string[] =>
  [...backgroundImage.matchAll(CSS_URL)]
    .map((match) => (match[1] ?? '').replace(/\\(.)/gu, '$1'))
    // Computed addresses are absolute; inline `data:` payloads are not reusable media assets.
    .filter((url) => /^https?:\/\//iu.test(url));
