import type {
  BrowserAuthoredIndex,
  BrowserCustomPropertyOutcome,
  CustomPropertyName,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperCustomProperty: (
    element: Element,
    index: BrowserAuthoredIndex,
    name: CustomPropertyName,
    depth: number,
  ) => BrowserCustomPropertyOutcome;
  var __ankhorageScraperEvaluateCustomProperty: (
    element: Element,
    index: BrowserAuthoredIndex,
    name: CustomPropertyName,
    depth: number,
  ) => BrowserCustomPropertyOutcome;
}

/*** Install evaluation of one custom property on one element through cascade and inheritance. */
export const installBrowserAuthoredCustomProperties = (): void => {
  const unknown = { kind: 'unknown' } as const;
  const invalid = { kind: 'invalid' } as const;
  const maxDepth = 32;
  const inherited = (
    element: Element,
    index: BrowserAuthoredIndex,
    name: CustomPropertyName,
    depth: number,
  ): BrowserCustomPropertyOutcome => {
    // Inheritance across a shadow boundary follows the flat tree, which is not modeled.
    if (!element.parentElement)
      return element.getRootNode() instanceof ShadowRoot ? unknown : invalid;
    return globalThis.__ankhorageScraperCustomProperty(
      element.parentElement,
      index,
      name,
      depth + 1,
    );
  };
  globalThis.__ankhorageScraperEvaluateCustomProperty = (element, index, name, depth) => {
    if (index.registeredProperties.includes(name) || depth > maxDepth) return unknown;
    const resolution = globalThis.__ankhorageScraperResolveAuthored(element, index, name);
    if (resolution.kind === 'unknown') return unknown;
    if (resolution.kind === 'none') return inherited(element, index, name, depth);
    const keyword = resolution.value.trim().toLowerCase();
    if (keyword === 'inherit' || keyword === 'unset') return inherited(element, index, name, depth);
    if (keyword === 'initial') return invalid;
    if (keyword === 'revert' || keyword === 'revert-layer') return unknown;
    const text = resolution.value;
    const outcome = globalThis.__ankhorageScraperSubstituteReferences(
      element,
      index,
      text,
      depth + 1,
    );
    if (outcome.kind !== 'value') return outcome;
    const own = resolution.condition === null ? [] : [resolution.condition];
    const conditions = globalThis.__ankhorageScraperUniqueConditions([
      ...own,
      ...outcome.conditions,
    ]);
    return { ...outcome, conditions };
  };
};
