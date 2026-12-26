declare global {
  var __ankhorageScraperSelectorReach: (compound: string) => string;
}

/*** Install widening of a compound to every element it could name once classes or attributes change. */
export const installBrowserSelectorReach = (): void => {
  /** One simple selector: its leading marker, then text with escapes, strings and brackets. */
  const simple =
    /(?:::?|[.#[])?(?:\\.|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|\]|[^\\"'()[\]:.#])+/gs;
  /** Class and attribute conditions, also inside `:not()` or `:is()`, are what a switch changes. */
  const switchable = /^[.[]|^:[^(]*\(.*[.[]/s;
  globalThis.__ankhorageScraperSelectorReach = (compound) =>
    (compound.match(simple) ?? []).filter((part) => !switchable.test(part)).join('') || '*';
};
