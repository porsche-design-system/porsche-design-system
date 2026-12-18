import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CANVAS_BACKGROUNDS,
  type CanvasFocus,
  type CanvasFocusChange,
  type CanvasLayout,
  focusFirstPossible,
  getActiveElement,
  getFocus,
  getFocusChange,
  getPushingSidebar,
  isInert,
  isWithinOpenOverlay,
  skipTransition,
} from './canvas-utils';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('CANVAS_BACKGROUNDS', () => {
  it('should list supported background values', () => {
    expect(CANVAS_BACKGROUNDS).toStrictEqual(['canvas', 'surface']);
  });
});

describe('skipTransition()', () => {
  it('should force a style recalculation while the transition is off and restore the transition afterwards', () => {
    const el = document.createElement('div');
    const transitionDuringRecalculation: string[] = [];
    vi.spyOn(el, 'getBoundingClientRect').mockImplementation(() => {
      transitionDuringRecalculation.push(el.style.transition);
      return new DOMRect();
    });

    skipTransition(el);

    expect(transitionDuringRecalculation).toStrictEqual(['none']);
    expect(el.style.transition).toBe('');
  });

  it('should not throw for an element that is not rendered yet', () => {
    expect(() => skipTransition(undefined)).not.toThrow();
  });
});

describe('getPushingSidebar()', () => {
  it.each([
    [false, false, false, undefined],
    [false, true, false, undefined],
    [false, false, true, undefined],
    [false, true, true, undefined],
    [true, false, false, undefined],
    [true, true, false, 'start'],
    [true, false, true, 'end'],
    [true, true, true, 'end'],
  ])(
    'should for isNarrowLayout=%s, isSidebarStartOpen=%s and isSidebarEndOpen=%s return %s',
    (isNarrowLayout, isSidebarStartOpen, isSidebarEndOpen, expected) => {
      expect(getPushingSidebar(isNarrowLayout, isSidebarStartOpen, isSidebarEndOpen)).toBe(expected);
    }
  );
});

describe('getFocus()', () => {
  // a canvas with its sidebars and the toggle of the start sidebar in its shadow root, and a slotted control
  const initCanvas = () => {
    const host = document.createElement('p-canvas');
    host.attachShadow({ mode: 'open' });
    const [sidebarStart, sidebarEnd] = [document.createElement('aside'), document.createElement('aside')];
    const [sidebarStartToggle, linkStart, linkEnd, control, outside] = Array.from({ length: 5 }, () =>
      document.createElement('button')
    );
    sidebarStart.append(linkStart);
    sidebarEnd.append(linkEnd);
    host.shadowRoot.append(sidebarStartToggle, sidebarStart, sidebarEnd, document.createElement('slot'));
    host.append(control);
    document.body.append(host, outside);
    const get = (): CanvasFocus => {
      const activeElement = getActiveElement();
      return getFocus(
        activeElement === document.body ? null : activeElement,
        host,
        sidebarStart,
        sidebarEnd,
        sidebarStartToggle
      );
    };
    return { get, host, sidebarStartToggle, linkStart, linkEnd, control, outside };
  };

  it('should return none while nothing is focused', () => {
    expect(initCanvas().get()).toBe('none');
  });

  it.each([
    ['linkStart', 'sidebar-start'],
    ['linkEnd', 'sidebar-end'],
    ['sidebarStartToggle', 'header-toggle'],
    ['control', 'canvas'],
    ['outside', 'outside'],
  ] as const)('should for the focus on %s return %s', (element, expected) => {
    const canvas = initCanvas();
    canvas[element].focus();

    expect(canvas.get()).toBe(expected);
  });

  it('should not throw for a canvas whose sidebars are not rendered', () => {
    const { host, control } = initCanvas();
    control.focus();

    expect(getFocus(control, host, undefined, undefined, undefined)).toBe('canvas');
  });
});

describe('getFocusChange()', () => {
  const layout = (isNarrowLayout: boolean, isSidebarStartOpen: boolean, isSidebarEndOpen: boolean): CanvasLayout => ({
    isNarrowLayout,
    isSidebarStartOpen,
    isSidebarEndOpen,
  });
  const [narrow, desktop] = [true, false];
  const [open, closed] = [true, false];
  const sidebarStart: CanvasFocusChange['candidates'] = ['sidebarStartButton', 'sidebarStart'];
  const sidebarEnd: CanvasFocusChange['candidates'] = ['sidebarEndButton', 'sidebarEnd'];

  describe('narrow layout, a sidebar starts to push the page aside', () => {
    it.each<[string, CanvasLayout, CanvasLayout, CanvasFocus, CanvasFocusChange]>([
      [
        'the start sidebar that opens takes the focus and remembers that nothing had it',
        layout(narrow, closed, closed),
        layout(narrow, open, closed),
        'none',
        { candidates: sidebarStart, elementToRestoreFocus: 'remember' },
      ],
      [
        'the end sidebar that opens takes the focus from the canvas',
        layout(narrow, closed, closed),
        layout(narrow, closed, open),
        'canvas',
        { candidates: sidebarEnd, elementToRestoreFocus: 'remember' },
      ],
      [
        'the start sidebar that opens takes the focus from its toggle in the header',
        layout(narrow, closed, closed),
        layout(narrow, open, closed),
        'header-toggle',
        { candidates: sidebarStart, elementToRestoreFocus: 'remember' },
      ],
      [
        'a sidebar that opens leaves the focus on an element outside the canvas',
        layout(narrow, closed, closed),
        layout(narrow, open, closed),
        'outside',
        { candidates: [], elementToRestoreFocus: 'remember' },
      ],
      [
        'the end sidebar that is open takes the focus when the layout switches to narrow',
        layout(desktop, closed, open),
        layout(narrow, closed, open),
        'canvas',
        { candidates: sidebarEnd, elementToRestoreFocus: 'remember' },
      ],
      [
        'the end sidebar that has the focus keeps it and what it took it from when the layout switches to narrow',
        layout(desktop, closed, open),
        layout(narrow, closed, open),
        'sidebar-end',
        { candidates: [], elementToRestoreFocus: 'keep' },
      ],
      [
        'the end sidebar that takes over from the start sidebar takes the focus and keeps what was remembered',
        layout(narrow, open, closed),
        layout(narrow, open, open),
        'sidebar-start',
        { candidates: sidebarEnd, elementToRestoreFocus: 'keep' },
      ],
      [
        'the start sidebar that takes over from the end sidebar takes the focus and keeps what was remembered',
        layout(narrow, open, open),
        layout(narrow, open, closed),
        'sidebar-end',
        { candidates: sidebarStart, elementToRestoreFocus: 'keep' },
      ],
    ])('%s', (_, previous, current, focus, expected) => {
      expect(getFocusChange(previous, current, focus, false)).toStrictEqual(expected);
    });
  });

  describe('narrow layout, the sidebar that pushed the page aside is closed', () => {
    it.each<[string, CanvasLayout, CanvasLayout, CanvasFocus, CanvasFocusChange]>([
      [
        'the start sidebar gives the focus back, or to its toggle in the header, or to the header',
        layout(narrow, open, closed),
        layout(narrow, closed, closed),
        'sidebar-start',
        { candidates: ['elementToRestoreFocus', 'sidebarStartToggle', 'header'], elementToRestoreFocus: 'forget' },
      ],
      [
        'the end sidebar gives the focus back, or to the header',
        layout(narrow, closed, open),
        layout(narrow, closed, closed),
        'sidebar-end',
        { candidates: ['elementToRestoreFocus', 'header'], elementToRestoreFocus: 'forget' },
      ],
      [
        'the focus is given back as well while nothing is focused',
        layout(narrow, open, closed),
        layout(narrow, closed, closed),
        'none',
        { candidates: ['elementToRestoreFocus', 'sidebarStartToggle', 'header'], elementToRestoreFocus: 'forget' },
      ],
      [
        'the focus stays on an element outside the canvas',
        layout(narrow, open, closed),
        layout(narrow, closed, closed),
        'outside',
        { candidates: [], elementToRestoreFocus: 'forget' },
      ],
      [
        'the focus stays in the start sidebar that is still open when the layout switches to desktop',
        layout(narrow, open, closed),
        layout(desktop, open, closed),
        'sidebar-start',
        { candidates: [], elementToRestoreFocus: 'forget' },
      ],
      [
        'the start sidebar that closes with the switch to desktop gives the focus to its toggle in the header',
        layout(narrow, open, closed),
        layout(desktop, closed, closed),
        'sidebar-start',
        { candidates: ['sidebarStartToggle', 'header'], elementToRestoreFocus: 'forget' },
      ],
      [
        'the end sidebar that closes with the switch to desktop gives the focus to the header',
        layout(narrow, closed, open),
        layout(desktop, closed, closed),
        'sidebar-end',
        { candidates: ['header'], elementToRestoreFocus: 'forget' },
      ],
    ])('%s', (_, previous, current, focus, expected) => {
      expect(getFocusChange(previous, current, focus, false)).toStrictEqual(expected);
    });
  });

  describe('a sidebar that a control of the header opens', () => {
    it.each<[string, CanvasLayout, CanvasLayout, CanvasFocus, boolean, CanvasFocusChange]>([
      [
        'the end sidebar takes the focus from the control that was activated and remembers it',
        layout(desktop, closed, closed),
        layout(desktop, closed, open),
        'canvas',
        true,
        { candidates: sidebarEnd, elementToRestoreFocus: 'remember' },
      ],
      [
        'the end sidebar leaves the focus on a control that was not activated',
        layout(desktop, closed, closed),
        layout(desktop, closed, open),
        'canvas',
        false,
        { candidates: [], elementToRestoreFocus: 'keep' },
      ],
      [
        'the start sidebar takes the focus from its toggle in the header, also when that was not activated',
        layout(desktop, closed, closed),
        layout(desktop, open, closed),
        'header-toggle',
        false,
        { candidates: sidebarStart, elementToRestoreFocus: 'forget' },
      ],
      [
        'the start sidebar takes the focus from another control that was activated',
        layout(desktop, closed, closed),
        layout(desktop, open, closed),
        'canvas',
        true,
        { candidates: sidebarStart, elementToRestoreFocus: 'forget' },
      ],
      [
        'the start sidebar leaves the focus on a control that was not activated',
        layout(desktop, closed, closed),
        layout(desktop, open, closed),
        'canvas',
        false,
        { candidates: [], elementToRestoreFocus: 'forget' },
      ],
      [
        'the start sidebar keeps what the open end sidebar remembered',
        layout(desktop, closed, open),
        layout(desktop, open, open),
        'header-toggle',
        false,
        { candidates: sidebarStart, elementToRestoreFocus: 'keep' },
      ],
      [
        'the end sidebar takes the focus when both open at once',
        layout(desktop, closed, closed),
        layout(desktop, open, open),
        'header-toggle',
        true,
        { candidates: sidebarEnd, elementToRestoreFocus: 'remember' },
      ],
      [
        'a sidebar that is open already does not take the focus',
        layout(desktop, open, open),
        layout(desktop, open, open),
        'canvas',
        true,
        { candidates: [], elementToRestoreFocus: 'keep' },
      ],
    ])('%s', (_, previous, current, focus, isHeaderControlActivated, expected) => {
      expect(getFocusChange(previous, current, focus, isHeaderControlActivated)).toStrictEqual(expected);
    });
  });

  describe('a sidebar that closes without having pushed the page aside', () => {
    it.each<[string, CanvasLayout, CanvasLayout, CanvasFocus, CanvasFocusChange]>([
      [
        'the start sidebar gives the focus to its toggle in the header',
        layout(desktop, open, closed),
        layout(desktop, closed, closed),
        'sidebar-start',
        { candidates: ['sidebarStartToggle', 'header'], elementToRestoreFocus: 'forget' },
      ],
      [
        'the start sidebar keeps what the open end sidebar remembered',
        layout(desktop, open, open),
        layout(desktop, closed, open),
        'sidebar-start',
        { candidates: ['sidebarStartToggle', 'header'], elementToRestoreFocus: 'keep' },
      ],
      [
        'the end sidebar gives the focus back, or to the header',
        layout(desktop, closed, open),
        layout(desktop, closed, closed),
        'sidebar-end',
        { candidates: ['elementToRestoreFocus', 'header'], elementToRestoreFocus: 'forget' },
      ],
      [
        'the end sidebar leaves the focus where it is when it does not have it, and forgets what it remembered',
        layout(desktop, closed, open),
        layout(desktop, closed, closed),
        'canvas',
        { candidates: [], elementToRestoreFocus: 'forget' },
      ],
      [
        'the start sidebar leaves the focus in the end sidebar',
        layout(desktop, open, open),
        layout(desktop, closed, open),
        'sidebar-end',
        { candidates: [], elementToRestoreFocus: 'keep' },
      ],
      [
        'the start sidebar that closes with the switch to narrow gives the focus to its toggle in the header',
        layout(desktop, open, open),
        layout(narrow, closed, closed),
        'sidebar-start',
        { candidates: ['sidebarStartToggle', 'header'], elementToRestoreFocus: 'forget' },
      ],
    ])('%s', (_, previous, current, focus, expected) => {
      expect(getFocusChange(previous, current, focus, false)).toStrictEqual(expected);
    });
  });

  describe('an update that leaves the sidebars as they are', () => {
    it.each<[string, CanvasLayout, CanvasFocus, CanvasFocusChange['elementToRestoreFocus']]>([
      ['the open end sidebar keeps what it remembered', layout(desktop, closed, open), 'sidebar-end', 'keep'],
      [
        'the start sidebar that pushes the page aside keeps what it remembered',
        layout(narrow, open, closed),
        'sidebar-start',
        'keep',
      ],
      ['without an open sidebar nothing is remembered', layout(desktop, closed, closed), 'none', 'forget'],
    ])('%s', (_, sameLayout, focus, elementToRestoreFocus) => {
      expect(getFocusChange(sameLayout, sameLayout, focus, true)).toStrictEqual({
        candidates: [],
        elementToRestoreFocus,
      });
    });
  });
});

describe('getActiveElement()', () => {
  it('should return the body when nothing is focused', () => {
    expect(getActiveElement()).toBe(document.body);
  });

  it('should return the focused element of the document', () => {
    const button = document.createElement('button');
    document.body.append(button);
    button.focus();

    expect(getActiveElement()).toBe(button);
  });

  it('should return the focused element within nested shadow roots', () => {
    const outerHost = document.createElement('div');
    const innerHost = document.createElement('div');
    const button = document.createElement('button');
    outerHost.attachShadow({ mode: 'open' }).append(innerHost);
    innerHost.attachShadow({ mode: 'open' }).append(button);
    document.body.append(outerHost);
    button.focus();

    expect(document.activeElement).toBe(outerHost);
    expect(getActiveElement()).toBe(button);
  });
});

describe('focusFirstPossible()', () => {
  const createButton = (): HTMLButtonElement => {
    const button = document.createElement('button');
    document.body.append(button);
    return button;
  };

  it('should focus the first element without scrolling', () => {
    const [first, second] = [createButton(), createButton()];
    const focusSpy = vi.spyOn(first, 'focus');

    focusFirstPossible([first, second]);

    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(first);
  });

  it('should skip what is missing or does not take the focus', () => {
    const [disabled, disconnected, last] = [createButton(), createButton(), createButton()];
    disabled.disabled = true;
    disconnected.remove();

    focusFirstPossible([undefined, null, disabled, disconnected, last]);

    expect(document.activeElement).toBe(last);
  });

  it('should leave the focus where it is when no element takes it', () => {
    const [focused, disabled] = [createButton(), createButton()];
    disabled.disabled = true;
    focused.focus();

    focusFirstPossible([disabled]);

    expect(document.activeElement).toBe(focused);
  });
});

describe('focusFirstPossible() with an inert element', () => {
  it('should skip an element that has just turned inert, although it still has the focus', () => {
    const sidebar = document.createElement('aside');
    const [link, toggle] = [document.createElement('a'), document.createElement('button')];
    link.setAttribute('href', '#');
    sidebar.append(link);
    document.body.append(sidebar, toggle);
    link.focus();
    sidebar.setAttribute('inert', '');

    focusFirstPossible([link, toggle]);

    expect(document.activeElement).toBe(toggle);
  });
});

describe('isInert()', () => {
  it('should return false for an element without an inert ancestor', () => {
    const button = document.createElement('button');
    document.body.append(button);

    expect(isInert(button)).toBe(false);
  });

  it('should return true for an inert element and for a descendant of one', () => {
    const container = document.createElement('div');
    const button = document.createElement('button');
    container.append(button);
    document.body.append(container);
    container.setAttribute('inert', '');

    expect(isInert(container)).toBe(true);
    expect(isInert(button)).toBe(true);
  });

  it('should return true for an element that is slotted into an inert element of a shadow root, also from a nested shadow root', () => {
    const host = document.createElement('div');
    const sidebar = document.createElement('aside');
    const nestedHost = document.createElement('div');
    const button = document.createElement('button');
    sidebar.append(document.createElement('slot'));
    host.attachShadow({ mode: 'open' }).append(sidebar);
    nestedHost.attachShadow({ mode: 'open' }).append(button);
    host.append(nestedHost);
    document.body.append(host);

    expect(isInert(button)).toBe(false);

    sidebar.setAttribute('inert', '');
    expect(isInert(nestedHost)).toBe(true);
    expect(isInert(button)).toBe(true);
  });
});

describe('isWithinOpenOverlay()', () => {
  // evaluated in a listener on the document, as the canvas does: the path of an event is empty after its dispatch
  const isEscapeWithinOpenOverlay = (target: Element, ancestor: HTMLElement): boolean => {
    let result: boolean;
    document.addEventListener('keydown', (e) => (result = isWithinOpenOverlay(e, ancestor)), { once: true });
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
    return result;
  };

  const initSidebar = (): HTMLElement => {
    const sidebar = document.createElement('aside');
    document.body.append(sidebar);
    return sidebar;
  };

  it('should return false for an event from the sidebar itself or from plain content in it', () => {
    const sidebar = initSidebar();
    const link = document.createElement('a');
    sidebar.append(link);

    expect(isEscapeWithinOpenOverlay(sidebar, sidebar)).toBe(false);
    expect(isEscapeWithinOpenOverlay(link, sidebar)).toBe(false);
  });

  it('should return true for an event from within an open dialog in the sidebar, not from a closed one', () => {
    const sidebar = initSidebar();
    const dialog = document.createElement('dialog');
    const button = document.createElement('button');
    dialog.append(button);
    sidebar.append(dialog);

    expect(isEscapeWithinOpenOverlay(button, sidebar)).toBe(false);

    dialog.setAttribute('open', '');
    expect(isEscapeWithinOpenOverlay(button, sidebar)).toBe(true);
  });

  it('should return true for an event from the trigger of an open popover in the shadow root they share', () => {
    const sidebar = initSidebar();
    const host = document.createElement('div');
    const trigger = document.createElement('button');
    const popover = document.createElement('div');
    popover.setAttribute('popover', 'manual');
    host.attachShadow({ mode: 'open' }).append(trigger, popover);
    sidebar.append(host);
    // jsdom does not implement the Popover API
    const isOpen = vi.fn().mockReturnValue(false);
    const matches = popover.matches.bind(popover);
    vi.spyOn(popover, 'matches').mockImplementation((selector) =>
      selector.includes(':popover-open') ? isOpen() : matches(selector)
    );

    expect(isEscapeWithinOpenOverlay(trigger, sidebar)).toBe(false);

    isOpen.mockReturnValue(true);
    expect(isEscapeWithinOpenOverlay(trigger, sidebar)).toBe(true);
  });

  it('should return false without support for the Popover API', () => {
    const sidebar = initSidebar();
    const popover = document.createElement('div');
    popover.setAttribute('popover', 'manual');
    sidebar.append(popover);
    vi.spyOn(popover, 'matches').mockImplementation((selector) => {
      if (selector.includes(':popover-open')) {
        throw new DOMException('unknown pseudo-class', 'SyntaxError');
      }
      return false;
    });

    expect(isEscapeWithinOpenOverlay(popover, sidebar)).toBe(false);
  });

  it('should return false for an event that does not come from within the given element', () => {
    const sidebar = initSidebar();
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);

    expect(isEscapeWithinOpenOverlay(dialog, sidebar)).toBe(false);
  });
});
