export type CanvasSidebarStartUpdateEventDetail = { open: boolean };

export const CANVAS_BACKGROUNDS = ['canvas', 'surface'] as const;
export type CanvasBackground = (typeof CANVAS_BACKGROUNDS)[number];

export type CanvasSidebar = 'start' | 'end';

// In the narrow layout, below breakpoint m, only one sidebar is shown, the end one first. It pushes the page aside,
// which is dimmed and inert until the sidebar is closed.
export const getPushingSidebar = (
  isNarrowLayout: boolean,
  isSidebarStartOpen: boolean,
  isSidebarEndOpen: boolean
): CanvasSidebar | undefined => {
  if (isNarrowLayout) {
    if (isSidebarEndOpen) {
      return 'end';
    }
    if (isSidebarStartOpen) {
      return 'start';
    }
  }
  return undefined;
};

// The focused element, also when it sits in a shadow root.
export const getActiveElement = (): HTMLElement | null => {
  let activeElement = document.activeElement;
  while (activeElement?.shadowRoot?.activeElement) {
    activeElement = activeElement.shadowRoot.activeElement;
  }
  return activeElement as HTMLElement | null;
};

// Focuses the first element that takes the focus. `focus()` does nothing on an element that is inert, disconnected or
// not focusable.
export const focusFirstPossible = (elements: (HTMLElement | null | undefined)[]): void => {
  elements.some((el) => {
    el?.focus({ preventScroll: true });
    return el?.matches(':focus-within');
  });
};

// Applies a pending style change of the element at once instead of animating it.
export const skipTransition = (el: HTMLElement | undefined): void => {
  if (el) {
    el.style.transition = 'none';
    // Forces the style recalculation while the transition is off. A method call, since the bundler drops a property read.
    el.getBoundingClientRect();
    el.style.transition = '';
  }
};
