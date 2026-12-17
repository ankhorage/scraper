import type {
  BrowserAuthoredContext,
  BrowserAuthoredIndex,
  BrowserAuthoredRule,
} from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperBuildAuthoredIndex: (bulk: boolean) => BrowserAuthoredIndex;
}

/*** Install the snapshot of every inspectable author rule and its cascade context. */
export const installBrowserAuthoredIndex = (): void => {
  const root: BrowserAuthoredContext = {
    applies: true,
    conditions: [],
    layer: null,
    layerResolvable: true,
    parentSelector: null,
  };
  globalThis.__ankhorageScraperBuildAuthoredIndex = (bulk) => {
    const sheets = [...document.styleSheets, ...document.adoptedStyleSheets];
    const entries = sheets.flatMap((sheet) => globalThis.__ankhorageScraperWalkSheet(sheet, root));
    const names = entries.flatMap((entry) => (entry.kind === 'layer' ? [entry.name] : []));
    const order = names.filter((name, position) => names.indexOf(name) === position);
    const schemes = entries.flatMap((entry) => (entry.kind === 'scheme' ? [entry.scheme] : []));
    const rules = entries.flatMap((entry): BrowserAuthoredRule[] => {
      if (entry.kind !== 'rule') return [];
      const { layerName, ...rule } = entry.rule;
      const layer = layerName === null ? -1 : order.indexOf(layerName.split('.')[0] ?? layerName);
      return [{ ...rule, layer: layer === -1 ? null : layer }];
    });
    return {
      colorSchemeVariants: (['dark', 'light'] as const).filter((scheme) =>
        schemes.includes(scheme),
      ),
      hasInaccessibleSheet: entries.some((entry) => entry.kind === 'inaccessible'),
      layerCount: order.length,
      matches: bulk ? globalThis.__ankhorageScraperMatchAuthoredInBulk(rules) : null,
      rules,
    };
  };
};
