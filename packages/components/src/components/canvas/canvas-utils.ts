export type CanvasSidebarStartUpdateEventDetail = { open: boolean };

export const CANVAS_BACKGROUNDS = ['canvas', 'surface'] as const;
export type CanvasBackground = (typeof CANVAS_BACKGROUNDS)[number];

// Applies a pending style change of the element at once instead of animating it.
export const skipTransition = (el: HTMLElement | undefined): void => {
  if (el) {
    el.style.transition = 'none';
    // Forces the style recalculation while the transition is off. A method call, since the bundler drops a property read.
    el.getBoundingClientRect();
    el.style.transition = '';
  }
};

// Focuses the first element that takes the focus. `focus()` does nothing on an element that is inert, disconnected or
// not focusable.
export const focusFirstPossible = (elements: (HTMLElement | null | undefined)[]): void => {
  elements.some((el) => {
    el?.focus({ preventScroll: true });
    return el?.matches(':focus-within');
  });
};
