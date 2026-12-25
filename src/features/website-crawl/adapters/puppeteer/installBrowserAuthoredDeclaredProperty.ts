import type {
  BrowserAuthoredIndex,
  CustomPropertyName,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperDeclaredProperty: (
    element: Element,
    index: BrowserAuthoredIndex,
    name: CustomPropertyName,
  ) => null | { readonly element: Element; readonly value: null | string };
}

/*** Install lookup of the winning custom-property declaration along inheritance; null when undeclared. */
export const installBrowserAuthoredDeclaredProperty = (): void => {
  globalThis.__ankhorageScraperDeclaredProperty = (element, index, name) => {
    const resolution = globalThis.__ankhorageScraperResolveAuthored(element, index, name);
    if (resolution.kind === 'unknown') return { element, value: null };
    const inherits =
      resolution.kind === 'none' || /^(inherit|unset)$/i.test(resolution.value.trim());
    if (!inherits) return { element, value: resolution.value };
    return element.parentElement
      ? globalThis.__ankhorageScraperDeclaredProperty(element.parentElement, index, name)
      : null;
  };
};
