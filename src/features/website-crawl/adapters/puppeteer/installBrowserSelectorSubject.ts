declare global {
  var __ankhorageScraperSelectorSubject: (selector: string) => string;
}

/*** Install extraction of the compound that names the element a selector styles. */
export const installBrowserSelectorSubject = (): void => {
  /** A functional pseudo-class holding a combinator describes context, not the subject. */
  const context = /:(is|where|not|has)\((?:[^()]|\([^()]*\))*[\s>+~](?:[^()]|\([^()]*\))*\)/gi;
  globalThis.__ankhorageScraperSelectorSubject = (selector) => {
    const flat = selector.replace(context, '');
    const masked = flat.replace(/\[[^\]]*\]|\((?:[^()]|\([^()]*\))*\)/g, (part) =>
      '_'.repeat(part.length),
    );
    const start = [...masked.matchAll(/[\s>+~]+/g)].reduce(
      (end, match) => match.index + match[0].length,
      0,
    );
    return flat.slice(start) || '*';
  };
};
