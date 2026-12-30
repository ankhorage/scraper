import type { Page } from 'puppeteer';

import type { WebsiteMobileNavigationEvidence } from '@ankhorage/contracts/website';

import type { CrawlViewport } from '../../../../types/public.js';

interface MobileControl {
  readonly headerRef: string;
  readonly hiddenPanelRefs: readonly string[];
  readonly triggerRef: string;
}

/*** Observe one opened primary mobile menu through a bounded source interaction. */
export const captureMobileNavigationAsync = async (
  page: Page,
  viewport: CrawlViewport,
): Promise<readonly WebsiteMobileNavigationEvidence[]> => {
  const controls = await page.evaluate(discoverMobileControls);
  if (controls.length === 0) return [];
  const [control] = controls;
  if (!control) return [];
  if (controls.length > 1)
    return [
      unavailable(control, viewport, 'ambiguous-trigger', 'Multiple menu controls are visible.'),
    ];
  const clicked = await page.evaluate(openMobileControl, control.triggerRef);
  try {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const panelRef = await page.evaluate(resolveMobilePanel, control);
    const measurement = panelRef
      ? await page.evaluate(measureMobilePanel, { control, panelRef, viewportId: viewport.id })
      : null;
    return [
      measurement ??
        unavailable(control, viewport, 'panel-hidden', 'No opened menu panel was visible.'),
    ];
  } finally {
    if (clicked) await page.evaluate(closeMobileControl, control.triggerRef);
  }
};

/*** Discover visible header controls associated with a navigation panel. */
function discoverMobileControls(): readonly MobileControl[] {
  const path = globalThis.__ankhorageScraperElementPath;
  return [...document.querySelectorAll('header,[role="banner"]')].flatMap((header) => {
    const hiddenPanels = [...header.querySelectorAll('nav,[role="navigation"]')].filter(
      (panel) => panel.querySelector('a[href]') && panel.getBoundingClientRect().height === 0,
    );
    return [
      ...header.querySelectorAll(
        'summary,button[aria-expanded="false"],[role="button"][aria-expanded="false"]',
      ),
    ].flatMap((trigger): MobileControl[] => {
      const rect = trigger.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || trigger.closest('li')) return [];
      if (getComputedStyle(trigger).visibility !== 'visible') return [];
      const details = trigger.closest('details');
      const controlledId = trigger.getAttribute('aria-controls');
      const panel = controlledId ? document.getElementById(controlledId) : details;
      const linked =
        panel?.closest('nav,[role="navigation"]') ??
        panel?.querySelector('nav,[role="navigation"]') ??
        trigger.closest('nav,[role="navigation"]');
      if (!(linked && panel?.querySelector('a[href]')) && hiddenPanels.length === 0) return [];
      return [
        {
          headerRef: path(header),
          hiddenPanelRefs: hiddenPanels.map(path),
          triggerRef: path(trigger),
        },
      ];
    });
  });
}

/*** Trigger the source control without navigating to a menu link. */
function openMobileControl(sourceRef: string): boolean {
  const control = globalThis.__ankhorageScraperFindElement(sourceRef);
  if (!(control instanceof HTMLElement)) return false;
  if (control.matches('summary') && control.closest('details')?.hasAttribute('open')) return false;
  control.click();
  return true;
}

/*** Restore the closed source state after measurement. */
function closeMobileControl(sourceRef: string): void {
  const control = globalThis.__ankhorageScraperFindElement(sourceRef);
  if (control instanceof HTMLElement) control.click();
}

/*** Resolve only the panel revealed by the source control. */
function resolveMobilePanel(control: MobileControl): null | string {
  const trigger = globalThis.__ankhorageScraperFindElement(control.triggerRef);
  if (!trigger) return null;
  const details = trigger.matches('summary') ? trigger.closest('details') : null;
  const controlledId = trigger.getAttribute('aria-controls');
  const panel = controlledId
    ? document.getElementById(controlledId)
    : details
      ? [...details.children].find((child) => child !== trigger && child.querySelector('a[href]'))
      : control.hiddenPanelRefs
          .map(globalThis.__ankhorageScraperFindElement)
          .find((node) => node && node.getBoundingClientRect().height > 0);
  return panel ? globalThis.__ankhorageScraperElementPath(panel) : null;
}

/*** Measure the actual visible panel, positioning ancestor and link alignment. */
function measureMobilePanel(input: {
  readonly control: MobileControl;
  readonly panelRef: string;
  readonly viewportId: string;
}): null | WebsiteMobileNavigationEvidence {
  const panel = globalThis.__ankhorageScraperFindElement(input.panelRef);
  if (!panel) return null;
  const box = panel.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0 || getComputedStyle(panel).visibility !== 'visible')
    return null;
  const style = getComputedStyle(panel);
  const ancestors = [] as Element[];
  for (let parent = panel.parentElement; parent; parent = parent.parentElement)
    ancestors.push(parent);
  const block =
    style.position === 'fixed'
      ? null
      : (ancestors.find((parent) => getComputedStyle(parent).position !== 'static') ?? null);
  const blockBox = block?.getBoundingClientRect() ?? {
    x: 0,
    y: 0,
    width: innerWidth,
    height: innerHeight,
  };
  const link = panel.querySelector('a[href]');
  return {
    availability: { missing: null, status: 'available' },
    containingBlock: {
      x: blockBox.x,
      y: blockBox.y,
      width: blockBox.width,
      height: blockBox.height,
    },
    containingBlockSourceRef: block ? globalThis.__ankhorageScraperElementPath(block) : null,
    direction: style.direction,
    headerSourceRef: input.control.headerRef,
    linkTextAlign: link ? getComputedStyle(link).textAlign : null,
    panel: { x: box.x, y: box.y, width: box.width, height: box.height },
    panelSourceRef: globalThis.__ankhorageScraperElementPath(panel),
    position: style.position,
    textAlign: style.textAlign,
    triggerSourceRef: input.control.triggerRef,
    viewport: { x: 0, y: 0, width: innerWidth, height: innerHeight },
    viewportId: input.viewportId,
  };
}

/*** Preserve uncertainty without manufacturing panel geometry. */
function unavailable(
  control: MobileControl,
  viewport: CrawlViewport,
  code: string,
  message: string,
): WebsiteMobileNavigationEvidence {
  return {
    availability: { missing: { code, message }, status: 'missing' },
    containingBlock: null,
    containingBlockSourceRef: null,
    direction: null,
    headerSourceRef: control.headerRef,
    linkTextAlign: null,
    panel: null,
    panelSourceRef: null,
    position: null,
    textAlign: null,
    triggerSourceRef: control.triggerRef,
    viewport: { x: 0, y: 0, width: viewport.width, height: viewport.height },
    viewportId: viewport.id,
  };
}
