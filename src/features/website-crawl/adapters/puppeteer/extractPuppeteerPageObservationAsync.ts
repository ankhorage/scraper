import { createHash } from 'node:crypto';

import type { Page } from 'puppeteer';

import type { PageObservation } from '../../../../types/public.js';
import type { CapturePageInput } from '../../ports/CapturePagePort.js';
import { measureCrawlPhaseAsync } from '../../utils/measureCrawlPhaseAsync.js';

import { captureDynamicElementsAsync } from './captureDynamicElementsAsync.js';
import { captureMobileNavigationAsync } from './captureMobileNavigationAsync.js';
import { captureSchemeColorsAsync } from './captureSchemeColorsAsync.js';
import { clearUnreadableStyleSheetsAsync } from './clearUnreadableStyleSheetsAsync.js';
import { extractDefaultElements } from './extractDefaultElements.js';
import { extractPageObservation } from './extractPageObservation.js';

/*** Extract the complete page observation after bounded navigation has completed. */
export const extractPuppeteerPageObservationAsync = async (
  page: Page,
  input: CapturePageInput,
  statusCode: number,
): Promise<PageObservation> => {
  const elements = await measureCrawlPhaseAsync(
    input.timing,
    'dom-extraction',
    async () => {
      const fontAssets = await clearUnreadableStyleSheetsAsync(page);
      await captureSchemeColorsAsync(page);
      return page.evaluate(extractDefaultElements, fontAssetReferences(fontAssets));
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
  const mobileNavigation = await captureMobileNavigationAsync(page, input.viewport);
  return page.evaluate(extractPageObservation, {
    dynamicElements,
    elements,
    mobileNavigation,
    statusCode,
    viewport: input.viewport,
  });
};

/*** Create canonical observed-media identities for browser-loaded font resources. */
const fontAssetReferences = (fontAssets: readonly string[]): Readonly<Record<string, string>> =>
  Object.fromEntries(fontAssets.map((url) => [url, hash(url)]));

/*** Create the stable observed-media identifier used in the portable document. */
const hash = (value: string): string =>
  createHash('sha256').update(value).digest('hex').slice(0, 24);
