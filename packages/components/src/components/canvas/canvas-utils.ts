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

export type CanvasLayout = { isNarrowLayout: boolean; isSidebarStartOpen: boolean; isSidebarEndOpen: boolean };

// Where the focus is: in a sidebar, on the toggle of the start sidebar in the header, elsewhere in the canvas, on an
// element outside the canvas or nowhere.
export type CanvasFocus = 'sidebar-start' | 'sidebar-end' | 'header-toggle' | 'canvas' | 'outside' | 'none';

// What may take the focus, by the name the canvas keeps the element under.
export type CanvasFocusCandidate =
  | 'sidebarStartButton'
  | 'sidebarStart'
  | 'sidebarEndButton'
  | 'sidebarEnd'
  | 'sidebarStartToggle'
  | 'header'
  | 'elementToRestoreFocus';

export type CanvasFocusChange = {
  // The first of them that takes the focus gets it, none leaves the focus where it is.
  candidates: CanvasFocusCandidate[];
  // Whether what has the focus before the update is remembered to give it back later, or what was remembered is
  // forgotten once the candidates are looked up.
  elementToRestoreFocus: 'remember' | 'forget' | 'keep';
};

export const getFocus = (
  activeElement: HTMLElement | null,
  host: HTMLElement,
  sidebarStart: HTMLElement | undefined,
  sidebarEnd: HTMLElement | undefined,
  sidebarStartToggle: HTMLElement | undefined
): CanvasFocus => {
  if (!activeElement) {
    return 'none';
  }
  if (sidebarStart?.matches(':focus-within')) {
    return 'sidebar-start';
  }
  if (sidebarEnd?.matches(':focus-within')) {
    return 'sidebar-end';
  }
  if (sidebarStartToggle?.matches(':focus-within')) {
    return 'header-toggle';
  }
  return host.matches(':focus-within') ? 'canvas' : 'outside';
};

const sidebarCandidates: Record<CanvasSidebar, CanvasFocusCandidate[]> = {
  start: ['sidebarStartButton', 'sidebarStart'],
  end: ['sidebarEndButton', 'sidebarEnd'],
};

// Decides where the focus goes with an update of the canvas, from the layout that is rendered, the one that is about
// to be, and where the focus is before the update. A sidebar that closes and a page that gets locked turn inert, which
// drops the focus from them, so it has to be decided before.
export const getFocusChange = (
  previous: CanvasLayout,
  current: CanvasLayout,
  focus: CanvasFocus,
  // Whether the focused element is a control of the header that was activated, so a sidebar that opens was opened by it.
  isHeaderControlActivated: boolean
): CanvasFocusChange => {
  const previousPushingSidebar = getPushingSidebar(
    previous.isNarrowLayout,
    previous.isSidebarStartOpen,
    previous.isSidebarEndOpen
  );
  const pushingSidebar = getPushingSidebar(
    current.isNarrowLayout,
    current.isSidebarStartOpen,
    current.isSidebarEndOpen
  );
  const hasPushingSidebarChanged = pushingSidebar !== previousPushingSidebar;
  // The focus is only moved when it is in the canvas or nowhere, never taken from an element outside.
  const isFocusOwner = focus !== 'outside';

  // Narrow layout: a sidebar that starts to push the page aside takes the focus on its button.
  if (hasPushingSidebarChanged && pushingSidebar) {
    const hasFocus = focus === `sidebar-${pushingSidebar}`;
    return {
      candidates: isFocusOwner && !hasFocus ? sidebarCandidates[pushingSidebar] : [],
      // A sidebar that has the focus already keeps what it took it from, as the end sidebar opened from the header.
      // So does a sidebar that takes over from the other one.
      elementToRestoreFocus: !previousPushingSidebar && !hasFocus ? 'remember' : 'keep',
    };
  }

  // Narrow layout: the sidebar that pushed the page aside is closed and gives the focus back.
  if (hasPushingSidebarChanged && current.isNarrowLayout && isFocusOwner) {
    return {
      candidates: [
        'elementToRestoreFocus',
        ...(previousPushingSidebar === 'start' ? (['sidebarStartToggle'] as const) : []),
        'header',
      ],
      elementToRestoreFocus: 'forget',
    };
  }

  // From here on no sidebar pushes the page aside, or the same one as before. What was remembered is of no use once
  // the page is operable again and the end sidebar is closed.
  const elementToRestoreFocus =
    hasPushingSidebarChanged || (!current.isSidebarEndOpen && !pushingSidebar) ? 'forget' : 'keep';

  // Every layout: a sidebar that a control of the header opens takes the focus on its button.
  if (current.isSidebarEndOpen && !previous.isSidebarEndOpen && isHeaderControlActivated) {
    return { candidates: sidebarCandidates.end, elementToRestoreFocus: 'remember' };
  }
  // The toggle of the start sidebar is such a control without having been activated: it leaves the header once the
  // sidebar is open, and the focus with it.
  if (
    current.isSidebarStartOpen &&
    !previous.isSidebarStartOpen &&
    (isHeaderControlActivated || focus === 'header-toggle')
  ) {
    return { candidates: sidebarCandidates.start, elementToRestoreFocus };
  }

  // Every layout: a sidebar that closes while it has the focus gives it to the header.
  if (focus === 'sidebar-start' && !current.isSidebarStartOpen) {
    return { candidates: ['sidebarStartToggle', 'header'], elementToRestoreFocus };
  }
  if (focus === 'sidebar-end' && !current.isSidebarEndOpen) {
    return {
      // What was remembered is gone already when the layout switches to desktop in the same update.
      candidates: hasPushingSidebarChanged ? ['header'] : ['elementToRestoreFocus', 'header'],
      elementToRestoreFocus,
    };
  }

  return { candidates: [], elementToRestoreFocus };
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
