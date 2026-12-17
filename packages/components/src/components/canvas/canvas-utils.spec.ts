import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CANVAS_BACKGROUNDS,
  focusFirstPossible,
  getActiveElement,
  getPushingSidebar,
  isInert,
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
