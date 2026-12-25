import type { AuthoredProperty } from '../../../../types/browserAuthored.js';

declare global {
  var __ankhorageScraperIsAnimatedColor: (element: Element, property: AuthoredProperty) => boolean;
}

/*** Install detection of colors under keyframes, whose readings prove nothing about the scheme. */
export const installBrowserAnimatedColor = (): void => {
  globalThis.__ankhorageScraperIsAnimatedColor = (element, property) => {
    const names =
      property === 'border-color'
        ? ['borderColor', 'borderTopColor']
        : [property.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()), 'borderColor'];
    return element.getAnimations().some((animation) => {
      if (!('CSSAnimation' in globalThis) || !(animation instanceof CSSAnimation)) return false;
      const frames = (animation.effect as KeyframeEffect | null)?.getKeyframes() ?? [];
      return frames.some((frame) => names.some((name) => name in frame));
    });
  };
};
