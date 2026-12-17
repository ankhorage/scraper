import type {
  AuthoredProperty,
  BrowserAuthoredCandidate,
  BrowserAuthoredIndex,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredCandidates: (
    element: Element,
    index: BrowserAuthoredIndex,
    property: AuthoredProperty,
  ) => BrowserAuthoredCandidate[];
}

/*** Install collection of every declaration that competes for one property on one element. */
export const installBrowserAuthoredCandidates = (): void => {
  const fromRules = (
    element: Element,
    index: BrowserAuthoredIndex,
    property: AuthoredProperty,
  ): BrowserAuthoredCandidate[] =>
    globalThis.__ankhorageScraperAuthoredMatches(element, index).flatMap((match) => {
      const rule = index.rules.at(match.ruleIndex);
      const declaration = rule?.declarations.find((entry) => entry.property === property);
      if (!rule || !declaration) return [];
      return [
        {
          ...declaration,
          ...rule,
          determinate: rule.applies === true && rule.layerResolvable,
          inline: false,
          order: match.ruleIndex,
          specificity: match.specificity,
        },
      ];
    });
  const fromInline = (element: Element, property: AuthoredProperty) => {
    const isStyled = element instanceof HTMLElement || element instanceof SVGElement;
    const declarations = isStyled
      ? globalThis.__ankhorageScraperReadAuthoredDeclarations(element.style)
      : [];
    return declarations
      .filter((declaration) => declaration.property === property)
      .map(({ important, value }): BrowserAuthoredCandidate => ({
        conditions: [],
        determinate: true,
        important,
        inline: true,
        layer: null,
        layerResolvable: true,
        order: Number.POSITIVE_INFINITY,
        specificity: 0,
        value,
      }));
  };
  globalThis.__ankhorageScraperAuthoredCandidates = (element, index, property) => [
    ...fromRules(element, index, property),
    ...fromInline(element, property),
  ];
};
