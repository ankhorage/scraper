import type { Page } from 'puppeteer';

import { installBrowserAuthoredBackground } from './installBrowserAuthoredBackground.js';
import { installBrowserAuthoredCandidates } from './installBrowserAuthoredCandidates.js';
import { installBrowserAuthoredConditions } from './installBrowserAuthoredConditions.js';
import { installBrowserAuthoredCustomProperties } from './installBrowserAuthoredCustomProperties.js';
import { installBrowserAuthoredCustomPropertyMemo } from './installBrowserAuthoredCustomPropertyMemo.js';
import { installBrowserAuthoredDeclarations } from './installBrowserAuthoredDeclarations.js';
import { installBrowserAuthoredIndex } from './installBrowserAuthoredIndex.js';
import { installBrowserAuthoredLayers } from './installBrowserAuthoredLayers.js';
import { installBrowserAuthoredMatches } from './installBrowserAuthoredMatches.js';
import { installBrowserAuthoredOtherRules } from './installBrowserAuthoredOtherRules.js';
import { installBrowserAuthoredReferences } from './installBrowserAuthoredReferences.js';
import { installBrowserAuthoredReferenceText } from './installBrowserAuthoredReferenceText.js';
import { installBrowserAuthoredResolution } from './installBrowserAuthoredResolution.js';
import { installBrowserAuthoredResolvedValue } from './installBrowserAuthoredResolvedValue.js';
import { installBrowserAuthoredStyle } from './installBrowserAuthoredStyle.js';
import { installBrowserAuthoredStyleRules } from './installBrowserAuthoredStyleRules.js';
import { installBrowserAuthoredValue } from './installBrowserAuthoredValue.js';
import { installBrowserAuthoredWalk } from './installBrowserAuthoredWalk.js';
import { installBrowserSelectorList } from './installBrowserSelectorList.js';
import { installBrowserSelectorSpecificity } from './installBrowserSelectorSpecificity.js';
import { installBrowserSimpleSpecificity } from './installBrowserSimpleSpecificity.js';

/*** Install the browser-only authored-style readers before any page script can run. */
export const installBrowserAuthoredEvidenceAsync = async (page: Page): Promise<void> => {
  await page.evaluateOnNewDocument(installBrowserSelectorList);
  await page.evaluateOnNewDocument(installBrowserSimpleSpecificity);
  await page.evaluateOnNewDocument(installBrowserSelectorSpecificity);
  await page.evaluateOnNewDocument(installBrowserAuthoredDeclarations);
  await page.evaluateOnNewDocument(installBrowserAuthoredStyleRules);
  await page.evaluateOnNewDocument(installBrowserAuthoredConditions);
  await page.evaluateOnNewDocument(installBrowserAuthoredLayers);
  await page.evaluateOnNewDocument(installBrowserAuthoredOtherRules);
  await page.evaluateOnNewDocument(installBrowserAuthoredWalk);
  await page.evaluateOnNewDocument(installBrowserAuthoredMatches);
  await page.evaluateOnNewDocument(installBrowserAuthoredIndex);
  await page.evaluateOnNewDocument(installBrowserAuthoredCandidates);
  await page.evaluateOnNewDocument(installBrowserAuthoredResolution);
  await page.evaluateOnNewDocument(installBrowserAuthoredCustomProperties);
  await page.evaluateOnNewDocument(installBrowserAuthoredCustomPropertyMemo);
  await page.evaluateOnNewDocument(installBrowserAuthoredReferenceText);
  await page.evaluateOnNewDocument(installBrowserAuthoredReferences);
  await page.evaluateOnNewDocument(installBrowserAuthoredResolvedValue);
  await page.evaluateOnNewDocument(installBrowserAuthoredValue);
  await page.evaluateOnNewDocument(installBrowserAuthoredBackground);
  await page.evaluateOnNewDocument(installBrowserAuthoredStyle);
};
