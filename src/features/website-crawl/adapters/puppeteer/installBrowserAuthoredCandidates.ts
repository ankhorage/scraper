import type {
  BrowserAuthoredCandidate,
  BrowserAuthoredIndex,
  CascadeProperty,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperAuthoredCandidates: (
    element: Element,
    index: BrowserAuthoredIndex,
    property: CascadeProperty,
  ) => BrowserAuthoredCandidate[];
}

/*** Install collection of every declaration that competes for one property on one element. */
export const installBrowserAuthoredCandidates = (): void => {
  const fromInline = (element: Element, property: CascadeProperty) => {
    const isStyled = element instanceof HTMLElement || element instanceof SVGElement;
    const declarations = isStyled
      ? globalThis.__ankhorageScraperReadAuthoredDeclarations(element.style)
      : [];
    return declarations
      .filter((declaration) =>
        globalThis.__ankhorageScraperBorderPropertiesCompete(
          element,
          property,
          declaration.property,
        ),
      )
      .map(({ borderPart, important, order, value }): BrowserAuthoredCandidate => ({
        ...(borderPart === undefined ? {} : { borderPart }),
        conditions: [],
        declarationOrder: order,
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
    ...globalThis.__ankhorageScraperAuthoredRuleCandidates(element, index, property),
    ...fromInline(element, property),
  ];
};
