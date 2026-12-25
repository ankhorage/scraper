import type {
  BrowserAuthoredIndex,
  BrowserAuthoredScheme,
  CustomPropertyName,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperSchemeChain: (
    element: Element,
    index: BrowserAuthoredIndex,
    text: string,
  ) => BrowserAuthoredScheme;
}

/*** Install collection of every custom property substituted into one authored color. */
export const installBrowserAuthoredSchemeChain = (): void => {
  const maxDepth = 32;
  const empty: BrowserAuthoredScheme = { failure: null, links: [], texts: [] };
  const failed = (failure: 'uninspectable' | 'unresolved'): BrowserAuthoredScheme => ({
    ...empty,
    failure,
  });
  const join = (
    left: BrowserAuthoredScheme,
    right: BrowserAuthoredScheme,
  ): BrowserAuthoredScheme => ({
    failure: left.failure ?? right.failure,
    links: [...left.links, ...right.links],
    texts: [...left.texts, ...right.texts],
  });
  const walk = (
    element: Element,
    index: BrowserAuthoredIndex,
    text: string,
    depth: number,
  ): BrowserAuthoredScheme => {
    const found = globalThis.__ankhorageScraperFindReference(text);
    if (found === null) return { ...empty, texts: [text] };
    if (found === undefined || depth > maxDepth) return failed('unresolved');
    const comma = found.inner.indexOf(',');
    const name = (
      comma === -1 ? found.inner : found.inner.slice(0, comma)
    ).trim() as CustomPropertyName;
    if (index.registeredProperties.includes(name)) return failed('uninspectable');
    const winner = globalThis.__ankhorageScraperDeclaredProperty(element, index, name);
    const link: BrowserAuthoredScheme = {
      ...empty,
      links: [{ name, value: winner?.value?.trim() ?? null }],
      texts: [found.head],
    };
    const fallback = comma === -1 ? null : found.inner.slice(comma + 1);
    // An undeclared property hands the chain to its fallback; an unreadable one ends it.
    const [owner, next] = winner === null ? [element, fallback] : [winner.element, winner.value];
    const inner = next === null ? failed('unresolved') : walk(owner, index, next, depth + 1);
    return join(link, join(inner, walk(element, index, found.tail, depth + 1)));
  };
  globalThis.__ankhorageScraperSchemeChain = (element, index, text) =>
    walk(element, index, text, 0);
};
