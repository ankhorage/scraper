import type {
  BrowserAuthoredIndex,
  BrowserAuthoredRule,
  CascadeProperty,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperDeclaredValues: (
    index: BrowserAuthoredIndex,
    name: CascadeProperty,
  ) => readonly string[];
  var __ankhorageScraperIsPrintOnly: (rule: BrowserAuthoredRule) => boolean;
  var __ankhorageScraperIsSchemeSwitchable: (index: BrowserAuthoredIndex, used: string) => boolean;
}

/*** Install lookup of every value the inspected stylesheets declare for one property. */
export const installBrowserAuthoredDeclaredValues = (): void => {
  const values = new WeakMap<BrowserAuthoredIndex, Map<CascadeProperty, readonly string[]>>();
  const styles = (selector: string): boolean => {
    try {
      return document.querySelector(selector) !== null;
    } catch {
      return false;
    }
  };
  /** Print never applies on screen, so it cannot switch the scheme of what a visitor sees. */
  globalThis.__ankhorageScraperIsPrintOnly = (rule) =>
    rule.conditions.some((condition) => /^@media\s+(only\s+)?print(?![-\w])/i.test(condition));
  globalThis.__ankhorageScraperDeclaredValues = (index, name) => {
    const known = values.get(index) ?? new Map<CascadeProperty, readonly string[]>();
    values.set(index, known);
    const declared =
      known.get(name) ??
      index.rules.flatMap((rule) =>
        globalThis.__ankhorageScraperIsPrintOnly(rule)
          ? []
          : rule.declarations.flatMap((declaration) =>
              declaration.property === name ? [declaration.value?.trim() ?? ''] : [],
            ),
      );
    known.set(name, declared);
    return declared;
  };
  /** A rule that styles nothing right now, yet states another `color-scheme`, is a switch. */
  globalThis.__ankhorageScraperIsSchemeSwitchable = (index, used) =>
    index.rules.some(
      (rule) =>
        !globalThis.__ankhorageScraperIsPrintOnly(rule) &&
        rule.declarations.some(
          ({ property, value }) => property === 'color-scheme' && value?.trim() !== used,
        ) &&
        (rule.applies !== true || !rule.parts.some(({ selector }) => styles(selector))),
    );
};
