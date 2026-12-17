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

// Whether the element or one of its ancestors in the flat tree is inert, across slots and shadow roots.
export const isInert = (el: HTMLElement): boolean => {
  let node: Node | null = el;
  while (node) {
    if (node instanceof HTMLElement && node.hasAttribute('inert')) {
      return true;
    }
    node = (node as Element).assignedSlot ?? node.parentNode ?? (node as ShadowRoot).host ?? null;
  }
  return false;
};

// Focuses the first element that takes the focus. `focus()` does nothing on an element that is disconnected or not
// focusable. An element that has just turned inert is skipped: it still counts as focused until the browser drops the
// focus from it.
export const focusFirstPossible = (elements: (HTMLElement | null | undefined)[]): void => {
  elements.some((el) => {
    if (!el || isInert(el)) {
      return false;
    }
    el.focus({ preventScroll: true });
    return el.matches(':focus-within');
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

const isOpenOverlay = (el: Element): boolean => {
  if (el.matches('dialog[open]')) {
    return true;
  }
  try {
    return el.matches('[popover]:popover-open');
  } catch {
    return false; // no support for the Popover API, so no open popover either
  }
};

// Whether an open dialog or popover sits between the origin of the event and the given ancestor. Escape belongs to that
// overlay then. The origin is either within the overlay or on its trigger, which shares a shadow root with it, as the
// button of `p-popover` does.
export const isWithinOpenOverlay = (e: Event, ancestor: HTMLElement): boolean => {
  const path = e.composedPath();
  const ancestorIndex = path.indexOf(ancestor);

  return path
    .slice(0, Math.max(ancestorIndex, 0))
    .filter((node): node is Element => node instanceof Element)
    .some(
      (el) =>
        isOpenOverlay(el) || Array.from(el.shadowRoot?.querySelectorAll('dialog,[popover]') ?? []).some(isOpenOverlay)
    );
};
