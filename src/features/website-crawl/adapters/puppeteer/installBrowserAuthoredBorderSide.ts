import type { CascadeProperty } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperPhysicalBorderSide: (
    element: Element,
    property: CascadeProperty,
  ) => 'bottom' | 'left' | 'right' | 'top' | null;
}

/*** Install element-aware conversion of physical and logical border edges to physical sides. */
export const installBrowserAuthoredBorderSide = (): void => {
  const blockStart = (writingMode: string): 'left' | 'right' | 'top' | null => {
    if (writingMode === 'horizontal-tb') return 'top';
    if (writingMode === 'vertical-lr' || writingMode === 'sideways-lr') return 'left';
    if (writingMode === 'vertical-rl' || writingMode === 'sideways-rl') return 'right';
    return null;
  };
  const opposite = (side: 'bottom' | 'left' | 'right' | 'top') =>
    side === 'top' ? 'bottom' : side === 'bottom' ? 'top' : side === 'left' ? 'right' : 'left';
  const inlineStart = (direction: string, writingMode: string) => {
    const vertical = writingMode.startsWith('vertical') || writingMode.startsWith('sideways');
    if (vertical) return direction === 'rtl' ? 'bottom' : 'top';
    return direction === 'rtl' ? 'right' : 'left';
  };
  globalThis.__ankhorageScraperPhysicalBorderSide = (element, property) => {
    const direct = /^border-(bottom|left|right|top)-(?:color|style|width)$/u.exec(property);
    if (direct?.[1]) return direct[1] as 'bottom' | 'left' | 'right' | 'top';
    const logical = /^border-(block|inline)-(end|start)-(?:color|style|width)$/u.exec(property);
    if (!logical?.[1] || !logical[2]) return null;
    const { direction, writingMode } = getComputedStyle(element);
    const start =
      logical[1] === 'block' ? blockStart(writingMode) : inlineStart(direction, writingMode);
    return start === null ? null : logical[2] === 'start' ? start : opposite(start);
  };
};
