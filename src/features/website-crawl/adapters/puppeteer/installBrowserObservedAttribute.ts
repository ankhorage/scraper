/*** Install bounded semantic, structural, and media attribute selection in the browser context. */
export const installBrowserObservedAttribute = (): void => {
  const observedAttributeNames = new Set(
    'alt checked class colspan content controls datetime disabled download for headers height href id itemscope itemprop itemtype kind label media muted name open placeholder poster preload role rowspan scope selected sizes src srcset start target title type value viewBox width xlink:href'.split(
      ' ',
    ),
  );
  globalThis.__ankhorageScraperIsObservedAttribute = (name) =>
    name.startsWith('aria-') ||
    observedAttributeNames.has(name) ||
    /^data-(animation|count|progress|state|value)$/i.test(name);
  globalThis.__ankhorageScraperExtractObservedAttributes = (element) =>
    [...element.getAttributeNames()]
      .filter((name, index, names) => names.indexOf(name) === index)
      .filter(globalThis.__ankhorageScraperIsObservedAttribute)
      .reduce(
        (attributes, name) => {
          const value = element.getAttribute(name);
          if (value === null) return attributes;
          const isUrl = name === 'href' || name === 'src' || name === 'xlink:href';
          const normalized = isUrl ? new URL(value, location.href).href : value;
          return { ...attributes, [name]: isUrl ? normalized : normalized.slice(0, 256) };
        },
        {} as Record<string, string>,
      );
};
