import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CANVAS_BACKGROUNDS,
  focusFirstPossible,
  getActiveElement,
  getPushingSidebar,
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
