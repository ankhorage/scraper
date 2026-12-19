import puppeteer, { type Browser, type Page } from 'puppeteer';

import type { BrowserAuthoredIndex } from '../../../../types/browserAuthored.js';
import type {
  CssObservation,
  ElementObservation,
  PageObservation,
} from '../../../../types/public.js';
import type { CapturePageInput, CapturePagePort } from '../../ports/CapturePagePort.js';
import { measureCrawlPhaseAsync } from '../../utils/measureCrawlPhaseAsync.js';

import { assertPuppeteerBoundedDocumentAsync } from './assertPuppeteerBoundedDocumentAsync.js';
import { assertPuppeteerPublicUrlAsync } from './assertPuppeteerPublicUrlAsync.js';
import { blockPuppeteerUnsafeRequestsAsync } from './blockPuppeteerUnsafeRequestsAsync.js';
import type { LayoutCss, VisualCss } from './browserExtractionTypes.js';
import { captureDynamicElementsAsync } from './captureDynamicElementsAsync.js';
import { clearUnreadableStyleSheetsAsync } from './clearUnreadableStyleSheetsAsync.js';
import { discoverBreakpointsAsync } from './discoverBreakpointsAsync.js';
import { extractDefaultElements } from './extractDefaultElements.js';
import { extractPageObservation } from './extractPageObservation.js';
import { installBrowserAnimationEvidence } from './installBrowserAnimationEvidence.js';
import { installBrowserAuthoredEvidenceAsync } from './installBrowserAuthoredEvidenceAsync.js';
import { installBrowserFontGlyphs } from './installBrowserFontGlyphs.js';
import { installBrowserObservedAttribute } from './installBrowserObservedAttribute.js';
import { installBrowserRelevantState } from './installBrowserRelevantState.js';
import { installBrowserTextRuns } from './installBrowserTextRuns.js';
import { probeResponsiveAsync } from './probeResponsiveAsync.js';
import { resolvePuppeteerPageAsync } from './resolvePuppeteerPageAsync.js';
interface PuppeteerOptions {
  readonly allowPrivateHostsForTests?: boolean;
  readonly launchArguments?: readonly string[];
}
declare global {
  var __ankhorageScraperElementPath: (element: Element) => string;
  var __ankhorageScraperFindElement: (sourceRef: string) => Element | null;
  var __ankhorageScraperExtractLayoutCss: (style: CSSStyleDeclaration) => LayoutCss;
  var __ankhorageScraperExtractVisualCss: (style: CSSStyleDeclaration) => VisualCss;
  var __ankhorageScraperExtractCss: (style: CSSStyleDeclaration) => CssObservation;
  var __ankhorageScraperExtractElement: (
    element: Element,
    authoredIndex?: BrowserAuthoredIndex,
  ) => ElementObservation;
  var __ankhorageScraperExtractFontGlyphs: (element: Element) => ElementObservation['glyphs'];
  var __ankhorageScraperIsObservedAttribute: (name: string) => boolean;
}
/*** Create the Puppeteer edge adapter used to collect serializable browser evidence. */
export const createPuppeteerCapturePage = async (
  options: PuppeteerOptions = {},
): Promise<CapturePagePort> => {
  const browser = await puppeteer.launch({
    ...(options.launchArguments ? { args: [...options.launchArguments] } : {}),
    headless: true,
  });

  return {
    capturePageAsync: async (input) => capturePageAsync(browser, input, options),
    resolvePageAsync: async (input) =>
      resolvePuppeteerPageAsync({
        assertBoundedDocumentAsync: assertPuppeteerBoundedDocumentAsync,
        assertPublicUrlAsync: (url) => assertPuppeteerPublicUrlAsync(url, options),
        blockUnsafeRequestsAsync: (page, origin, isNavigationAllowedAsync) =>
          blockPuppeteerUnsafeRequestsAsync(page, options, origin, isNavigationAllowedAsync),
        browser,
        input,
      }),
    discoverBreakpointsAsync: async (input) =>
      discoverBreakpointsAsync({
        assertBoundedDocumentAsync: assertPuppeteerBoundedDocumentAsync,
        assertPublicUrlAsync: assertPuppeteerPublicUrlAsync,
        blockUnsafeRequestsAsync: blockPuppeteerUnsafeRequestsAsync,
        browser,
        input,
        options,
      }),
    probeResponsiveAsync: async ({ conditions, widths, ...input }) =>
      probeResponsiveAsync({
        assertBoundedDocumentAsync: assertPuppeteerBoundedDocumentAsync,
        assertPublicUrlAsync: assertPuppeteerPublicUrlAsync,
        blockUnsafeRequestsAsync: blockPuppeteerUnsafeRequestsAsync,
        browser,
        conditions,
        input,
        options,
        widths,
      }),
    closeAsync: async () => browser.close(),
  };
};
/*** Navigate one bounded viewport after installing only browser-context extraction functions. */
const capturePageAsync = async (
  browser: Browser,
  input: CapturePageInput,
  options: PuppeteerOptions,
): Promise<PageObservation> => {
  await assertPuppeteerPublicUrlAsync(input.url, options);
  const page = await browser.newPage();
  try {
    await page.setViewport({ height: input.viewport.height, width: input.viewport.width });
    await installBrowserExtractionAsync(page);
    await configurePuppeteerCaptureNavigationAsync(page, input, options);
    const response = await measureCrawlPhaseAsync(
      input.timing,
      'navigation',
      () =>
        page.goto(input.url, {
          timeout: input.timeoutMs,
          waitUntil: 'networkidle2',
        }),
      input.viewport.id,
    );
    await assertPuppeteerPublicUrlAsync(page.url(), options);
    await assertPuppeteerBoundedDocumentAsync(page, input.maxBytes);
    const elements = await measureCrawlPhaseAsync(
      input.timing,
      'dom-extraction',
      async () => {
        await clearUnreadableStyleSheetsAsync(page);
        return page.evaluate(extractDefaultElements);
      },
      input.viewport.id,
    );
    const dynamicElements = await captureDynamicElementsAsync(
      page,
      input.timeoutMs,
      input.dynamicCapture,
      input.timing,
      input.viewport.id,
    );
    return page.evaluate(extractPageObservation, {
      dynamicElements,
      elements,
      statusCode: response?.status() ?? 0,
      viewport: input.viewport,
    });
  } finally {
    await page.close();
  }
};
/*** Install the request boundary that authorizes each browser document navigation. */
const configurePuppeteerCaptureNavigationAsync = async (
  page: Page,
  input: CapturePageInput,
  options: PuppeteerOptions,
): Promise<void> =>
  blockPuppeteerUnsafeRequestsAsync(page, options, input.origin, input.isNavigationAllowedAsync);

/*** Install the browser-only helper functions before every navigation or redirect can replace them. */
const installBrowserExtractionAsync = async (page: Page): Promise<void> => {
  await page.evaluateOnNewDocument(installBrowserPath);
  await page.evaluateOnNewDocument(installBrowserTextRuns);
  await page.evaluateOnNewDocument(installBrowserLayoutCss);
  await page.evaluateOnNewDocument(installBrowserVisualCss);
  await page.evaluateOnNewDocument(installBrowserCss);
  await page.evaluateOnNewDocument(installBrowserAnimationEvidence);
  await installBrowserAuthoredEvidenceAsync(page);
  await page.evaluateOnNewDocument(installBrowserFontGlyphs);
  await page.evaluateOnNewDocument(installBrowserObservedAttribute);
  await page.evaluateOnNewDocument(installBrowserRelevantState);
  await page.evaluateOnNewDocument(installBrowserElement);
};

/*** Install stable DOM-path extraction in the browser context. */
const installBrowserPath = (): void => {
  globalThis.__ankhorageScraperElementPath = (element) => {
    const parts = [] as string[];
    for (let current: Element | null = element; current; current = current.parentElement) {
      const index = current.parentElement
        ? [...current.parentElement.children].indexOf(current)
        : 0;
      parts.unshift(`${current.tagName.toLowerCase()}:${index}`);
    }
    return parts.join('/');
  };
  globalThis.__ankhorageScraperFindElement = (sourceRef) =>
    sourceRef.split('/').reduce<Element | null>((parent, segment, index) => {
      if (!parent) return null;
      return index === 0
        ? document.documentElement
        : parent.children.item(Number(segment.split(':').at(-1)));
    }, document.documentElement);
};

/*** Install layout-specific computed CSS extraction in the browser context. */
const installBrowserLayoutCss = (): void => {
  globalThis.__ankhorageScraperExtractLayoutCss = (style) => ({
    alignContent: style.alignContent,
    alignItems: style.alignItems,
    alignSelf: style.alignSelf,
    display: style.display,
    flexBasis: style.flexBasis,
    flexDirection: style.flexDirection,
    flexGrow: style.flexGrow,
    flexShrink: style.flexShrink,
    flexWrap: style.flexWrap,
    gap: style.gap,
    gridAutoColumns: style.gridAutoColumns,
    gridAutoFlow: style.gridAutoFlow,
    gridAutoRows: style.gridAutoRows,
    gridColumn: style.gridColumn,
    gridColumnEnd: style.gridColumnEnd,
    gridColumnStart: style.gridColumnStart,
    gridRow: style.gridRow,
    gridRowEnd: style.gridRowEnd,
    gridRowStart: style.gridRowStart,
    gridTemplateColumns: style.gridTemplateColumns,
    gridTemplateRows: style.gridTemplateRows,
    justifyContent: style.justifyContent,
    justifyItems: style.justifyItems,
    justifySelf: style.justifySelf,
    order: style.order,
    overflow: style.overflow,
    overflowX: style.overflowX,
    overflowY: style.overflowY,
    placeContent: style.placeContent,
    placeItems: style.placeItems,
    placeSelf: style.placeSelf,
    position: style.position,
  });
};

/*** Install visual and typography CSS extraction in the browser context. */
const installBrowserVisualCss = (): void => {
  globalThis.__ankhorageScraperExtractVisualCss = (style) => ({
    backgroundColor: style.backgroundColor,
    backgroundImage: style.backgroundImage,
    backgroundPosition: style.backgroundPosition,
    backgroundRepeat: style.backgroundRepeat,
    backgroundSize: style.backgroundSize,
    borderColor: style.borderColor,
    borderRadius: style.borderRadius,
    borderWidth: style.borderWidth,
    boxShadow: style.boxShadow,
    color: style.color,
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontStyle: style.fontStyle,
    fontWeight: style.fontWeight,
    letterSpacing: style.letterSpacing,
    lineHeight: style.lineHeight,
    opacity: style.opacity,
    animation: style.animation,
    textAlign: style.textAlign,
    textDecoration: style.textDecoration,
    transform: style.transform,
    transition: style.transition,
    visibility: style.visibility,
  });
};

/*** Combine complete computed CSS from browser-local layout and visual readers. */
const installBrowserCss = (): void => {
  globalThis.__ankhorageScraperExtractCss = (style) => ({
    ...globalThis.__ankhorageScraperExtractLayoutCss(style),
    ...globalThis.__ankhorageScraperExtractVisualCss(style),
    margin: {
      bottom: style.marginBottom,
      left: style.marginLeft,
      right: style.marginRight,
      top: style.marginTop,
    },
    padding: {
      bottom: style.paddingBottom,
      left: style.paddingLeft,
      right: style.paddingRight,
      top: style.paddingTop,
    },
  });
};

/*** Install element extraction that retains direct text nodes and styled inline descendants. */
const installBrowserElement = (): void => {
  globalThis.__ankhorageScraperExtractElement = (
    element,
    authoredIndex = globalThis.__ankhorageScraperBuildAuthoredIndex(false),
  ) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const textRuns = globalThis.__ankhorageScraperExtractDirectTextRuns(element);
    const parent = element.parentNode;
    if (!parent) throw new Error('Observed element has no parent node.');
    const attributes = [...element.getAttributeNames()]
      .filter((name, index, names) => names.indexOf(name) === index)
      .filter(globalThis.__ankhorageScraperIsObservedAttribute)
      .reduce(
        (result, name) => {
          const value = element.getAttribute(name);
          if (value === null) return result;
          const isUrl = name === 'href' || name === 'src' || name === 'xlink:href';
          const normalized = isUrl ? new URL(value, location.href).href : value;
          const observedValue = isUrl ? normalized : normalized.slice(0, 256);
          return { ...result, [name]: observedValue };
        },
        {} as Record<string, string>,
      );
    return {
      attributes,
      authored: globalThis.__ankhorageScraperExtractAuthored(element, authoredIndex),
      css: globalThis.__ankhorageScraperExtractCss(style),
      domChildIndex: [...parent.childNodes].indexOf(element),
      glyphs: globalThis.__ankhorageScraperExtractFontGlyphs(element),
      id: globalThis.__ankhorageScraperElementPath(element),
      ...(element.parentElement
        ? { parentId: globalThis.__ankhorageScraperElementPath(element.parentElement) }
        : {}),
      rect: { height: rect.height, width: rect.width, x: rect.x, y: rect.y },
      tagName: element.tagName.toLowerCase(),
      text: textRuns.map((run) => run.text).join(''),
      textRuns,
      visible:
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        style.opacity !== '0' &&
        rect.width > 0 &&
        rect.height > 0,
    };
  };
};
