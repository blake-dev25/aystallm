import type { Attachment } from 'svelte/attachments';

const SPACING_SCALE_PROPERTY = '--viewport-fit-spacing-scale';
const ROOMY_BOTTOM_PROPERTY = '--viewport-fit-roomy-bottom';
const TIGHT_BOTTOM_PROPERTY = '--viewport-fit-tight-bottom';

type SpacingScaleExtreme = 0 | 1;

function documentBottomAtSpacingScale(
  element: HTMLElement,
  spacingScale: SpacingScaleExtreme
): number {
  element.style.setProperty(SPACING_SCALE_PROPERTY, String(spacingScale));
  return element.getBoundingClientRect().bottom + window.scrollY;
}

function measureSpacingExtremes(element: HTMLElement): void {
  const roomyBottom = documentBottomAtSpacingScale(element, 1);
  const tightBottom = documentBottomAtSpacingScale(element, 0);
  element.style.removeProperty(SPACING_SCALE_PROPERTY);
  element.style.setProperty(ROOMY_BOTTOM_PROPERTY, `${roomyBottom}px`);
  element.style.setProperty(TIGHT_BOTTOM_PROPERTY, `${tightBottom}px`);
}

export const fitSpacingToViewport: Attachment<HTMLElement> = (element) => {
  let pendingMeasurementFrame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(pendingMeasurementFrame);
    pendingMeasurementFrame = requestAnimationFrame(() => measureSpacingExtremes(element));
  });
  observer.observe(element);
  return () => {
    cancelAnimationFrame(pendingMeasurementFrame);
    observer.disconnect();
  };
};
