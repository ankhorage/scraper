import type {
  AuthoredProperty,
  BrowserAuthoredDeclaration,
  BrowserAuthoredIndex,
  BrowserAuthoredRule,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperIsRedefined: (
    element: Element,
    index: BrowserAuthoredIndex,
    property: AuthoredProperty,
    value: string,
  ) => boolean;
}

/*** Install lookup of declarations that could replace a color when the source switches its scheme. */
export const installBrowserAuthoredRedefinitions = (): void => {
  type Redefinitions = WeakMap<Element, BrowserAuthoredDeclaration[]>;
  const memo = new WeakMap<BrowserAuthoredIndex, Redefinitions>();
  /** Interaction states are not scheme switches, and a pseudo-element is not the element. */
  const stateful =
    /::|:(after|before|first-letter|first-line|hover|active|focus|focus-visible|focus-within)(?![-\w])/i;
  const find = (selector: string): readonly Element[] => {
    try {
      return [...document.querySelectorAll(selector)];
    } catch {
      return [];
    }
  };
  /** Record a color rule for elements its subject names while the whole rule does not reach them. */
  const record = (found: Redefinitions, rule: BrowserAuthoredRule): void => {
    const declarations = rule.declarations.filter(
      (declaration) => /(^|-)color$/u.test(declaration.property) || declaration.borderPart,
    );
    if (declarations.length === 0 || globalThis.__ankhorageScraperIsPrintOnly(rule)) return;
    rule.parts
      .filter(({ selector }) => !stateful.test(selector))
      .forEach(({ selector }) => {
        const current = new Set(rule.applies === true ? find(selector) : []);
        find(globalThis.__ankhorageScraperSelectorSubject(selector))
          .filter((element) => !current.has(element))
          .forEach((element) =>
            found.set(element, [...(found.get(element) ?? []), ...declarations]),
          );
      });
  };
  const collect = (index: BrowserAuthoredIndex): Redefinitions => {
    const found: Redefinitions = new WeakMap();
    index.rules.forEach((rule) => record(found, rule));
    return found;
  };
  globalThis.__ankhorageScraperIsRedefined = (element, index, property, value) => {
    const redefinitions = memo.get(index) ?? collect(index);
    memo.set(index, redefinitions);
    return (redefinitions.get(element) ?? []).some(
      (redefinition) =>
        redefinition.value?.trim() !== value.trim() &&
        globalThis.__ankhorageScraperBorderPropertiesCompete(
          element,
          property,
          redefinition.property,
        ),
    );
  };
};
