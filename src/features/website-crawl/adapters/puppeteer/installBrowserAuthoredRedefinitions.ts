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
  interface Redefinition {
    readonly declarations: readonly BrowserAuthoredDeclaration[];
    readonly reach: string;
    readonly selector: null | string;
  }
  const memo = new WeakMap<BrowserAuthoredIndex, readonly Redefinition[]>();
  /** Interaction states are not scheme switches, and a pseudo-element is not the element. */
  const stateful =
    /::|:(after|before|first-letter|first-line|hover|active|focus|focus-visible|focus-within)(?![-\w])/i;
  const matches = (element: Element, selector: string): boolean => {
    try {
      return element.matches(selector);
    } catch {
      return false;
    }
  };
  /** List the color rules with the elements each could reach once classes or attributes change. */
  const record = (rule: BrowserAuthoredRule): Redefinition[] => {
    const declarations = rule.declarations.filter(
      (declaration) => /(^|-)color$/u.test(declaration.property) || declaration.borderPart,
    );
    if (declarations.length === 0 || globalThis.__ankhorageScraperIsPrintOnly(rule)) return [];
    return rule.parts
      .filter(({ selector }) => !stateful.test(selector))
      .map(({ selector }) => ({
        declarations,
        reach: globalThis.__ankhorageScraperSelectorReach(
          globalThis.__ankhorageScraperSelectorSubject(selector),
        ),
        selector: rule.applies === true ? selector : null,
      }));
  };
  globalThis.__ankhorageScraperIsRedefined = (element, index, property, value) => {
    const redefinitions = memo.get(index) ?? index.rules.flatMap(record);
    memo.set(index, redefinitions);
    return redefinitions.some(
      ({ declarations, reach, selector }) =>
        declarations.some(
          (redefinition) =>
            redefinition.value?.trim() !== value.trim() &&
            globalThis.__ankhorageScraperBorderPropertiesCompete(
              element,
              property,
              redefinition.property,
            ),
        ) &&
        matches(element, reach) &&
        // A rule that reaches the element now already took part in the observed cascade.
        !(selector !== null && matches(element, selector)),
    );
  };
};
