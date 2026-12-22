import type {
  BrowserAuthoredCandidate,
  BrowserAuthoredIndex,
  CascadeProperty,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredRuleCandidates: (
    element: Element,
    index: BrowserAuthoredIndex,
    property: CascadeProperty,
  ) => BrowserAuthoredCandidate[];
}

/*** Install collection of rule declarations that compete for one physical border component. */
export const installBrowserAuthoredRuleCandidates = (): void => {
  globalThis.__ankhorageScraperAuthoredRuleCandidates = (element, index, property) =>
    globalThis.__ankhorageScraperAuthoredMatches(element, index).flatMap((match) => {
      const rule = index.rules.at(match.ruleIndex);
      if (!rule) return [];
      return rule.declarations
        .filter((declaration) =>
          globalThis.__ankhorageScraperBorderPropertiesCompete(
            element,
            property,
            declaration.property,
          ),
        )
        .map((declaration): BrowserAuthoredCandidate => ({
          ...declaration,
          ...rule,
          declarationOrder: declaration.order,
          determinate: rule.applies === true && rule.layerResolvable,
          inline: false,
          order: match.ruleIndex,
          specificity: match.specificity,
        }));
    });
};
