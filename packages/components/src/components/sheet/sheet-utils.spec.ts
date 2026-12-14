import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSheetSwipeController,
  getSwipeAxis,
  getSwipeBackdropBackgroundColor,
  hasExcludedSwipeTarget,
  isScrolledToTop,
  SHEET_ARIA_ATTRIBUTES,
  SHEET_BACKGROUNDS,
  type SheetSwipeController,
  shouldDismissBySwipe,
} from './sheet-utils';

const withScrollMetrics = (element: HTMLElement, scrollHeight: number, clientHeight: number, scrollTop = 0): void => {
  Object.defineProperty(element, 'scrollHeight', { configurable: true, value: scrollHeight });
  Object.defineProperty(element, 'clientHeight', { configurable: true, value: clientHeight });
  element.scrollTop = scrollTop;
};

describe('SHEET_ARIA_ATTRIBUTES', () => {
  it('should list supported aria attributes', () => {
    expect(SHEET_ARIA_ATTRIBUTES).toStrictEqual(['aria-label', 'role']);
  });
});

describe('SHEET_BACKGROUNDS', () => {
  it('should list supported background values', () => {
    expect(SHEET_BACKGROUNDS).toStrictEqual(['canvas', 'surface']);
  });
});

describe('isScrolledToTop', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('should be false when the sheet scroller is scrolled', () => {
    const scroller = document.createElement('div');
    scroller.style.overflowY = 'auto';
    withScrollMetrics(scroller, 400, 200, 12);
    const child = document.createElement('div');

    expect(isScrolledToTop([child, scroller], scroller)).toBe(false);
  });

  it('should be false when a nested scroll container is scrolled even if the sheet scroller is at the top', () => {
    const scroller = document.createElement('div');
    scroller.style.overflowY = 'auto';
    withScrollMetrics(scroller, 400, 200, 0);
    const nested = document.createElement('div');
    nested.style.overflowY = 'auto';
    withScrollMetrics(nested, 300, 100, 8);
    // getComputedStyle() only resolves the overflow of connected elements, like in a browser
    scroller.append(nested);
    document.body.append(scroller);

    expect(isScrolledToTop([nested, scroller], scroller)).toBe(false);
  });

  it('should be true when every scroll container up to the sheet scroller is at the top', () => {
    const scroller = document.createElement('div');
    scroller.style.overflowY = 'auto';
    withScrollMetrics(scroller, 400, 200, 0);
    const nested = document.createElement('div');
    nested.style.overflowY = 'auto';
    withScrollMetrics(nested, 300, 100, 0);
    // getComputedStyle() only resolves the overflow of connected elements, like in a browser
    scroller.append(nested);
    document.body.append(scroller);

    expect(isScrolledToTop([nested, scroller], scroller)).toBe(true);
  });
});

describe('hasExcludedSwipeTarget', () => {
  const ownDialog = document.createElement('dialog');

  it('should ignore form controls, labels, buttons, links, editable regions, canvas, draggable elements and nested dialogs', () => {
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const select = document.createElement('select');
    const label = document.createElement('label');
    const button = document.createElement('button');
    const link = document.createElement('a');
    link.href = '#target';
    const roleButton = document.createElement('div');
    roleButton.setAttribute('role', 'button');
    const editable = document.createElement('div');
    editable.setAttribute('contenteditable', 'true');
    const canvas = document.createElement('canvas');
    const draggable = document.createElement('div');
    draggable.setAttribute('draggable', 'true');
    const nestedDialog = document.createElement('dialog');

    for (const target of [
      input,
      textarea,
      select,
      label,
      button,
      link,
      roleButton,
      editable,
      canvas,
      draggable,
      nestedDialog,
    ]) {
      expect(hasExcludedSwipeTarget([target, ownDialog], ownDialog)).toBe(true);
    }
  });

  it('should allow a gesture on non-interactive content, an anchor without href or a non-editable region', () => {
    const content = document.createElement('p');
    const anchorWithoutHref = document.createElement('a');
    const nonEditable = document.createElement('div');
    nonEditable.setAttribute('contenteditable', 'false');

    expect(hasExcludedSwipeTarget([content, ownDialog], ownDialog)).toBe(false);
    expect(hasExcludedSwipeTarget([anchorWithoutHref, ownDialog], ownDialog)).toBe(false);
    expect(hasExcludedSwipeTarget([nonEditable, ownDialog], ownDialog)).toBe(false);
  });

  it('should stop at the own dialog so ancestors outside the sheet are never checked', () => {
    const content = document.createElement('p');
    const outerButton = document.createElement('button');

    expect(hasExcludedSwipeTarget([content, ownDialog, outerButton], ownDialog)).toBe(false);
  });
});

describe('getSwipeAxis', () => {
  it('should stay undecided until the gesture has moved 8px', () => {
    expect(getSwipeAxis(3, 4)).toBeNull();
  });

  it('should lock to the dominant axis', () => {
    expect(getSwipeAxis(2, 20)).toBe('y');
    expect(getSwipeAxis(20, 2)).toBe('x');
  });
});

describe('shouldDismissBySwipe', () => {
  it('should dismiss once the drag passes the capped distance threshold', () => {
    expect(shouldDismissBySwipe(99, 0, 400)).toBe(false);
    expect(shouldDismissBySwipe(100, 0, 400)).toBe(true);
    expect(shouldDismissBySwipe(180, 0, 2000)).toBe(true);
    expect(shouldDismissBySwipe(179, 0, 2000)).toBe(false);
  });

  it('should dismiss a short downward flick, tolerate minor thumb-lift jitter, and cancel an intentional upward flick', () => {
    expect(shouldDismissBySwipe(21, 0.5, 400)).toBe(true);
    expect(shouldDismissBySwipe(20, 0.5, 400)).toBe(false);
    expect(shouldDismissBySwipe(160, -0.2, 400)).toBe(true);
    expect(shouldDismissBySwipe(160, -0.5, 400)).toBe(false);
  });
});

describe('getSwipeBackdropBackgroundColor', () => {
  it('should keep the full backdrop at the origin and fade it as the sheet moves down', () => {
    expect(getSwipeBackdropBackgroundColor(0, 400)).toBe(
      'color-mix(in srgb, var(--p-color-backdrop) 100%, transparent)'
    );
    expect(getSwipeBackdropBackgroundColor(100, 400)).toBe(
      'color-mix(in srgb, var(--p-color-backdrop) 75%, transparent)'
    );
  });

  it('should stop at 1% so the close transition still changes the background color', () => {
    expect(getSwipeBackdropBackgroundColor(1000, 400)).toBe(
      'color-mix(in srgb, var(--p-color-backdrop) 1%, transparent)'
    );
  });
});

describe('createSheetSwipeController', () => {
  let dialog: HTMLDialogElement;
  let scroller: HTMLDivElement;
  let sheet: HTMLDivElement;
  let swipeHandle: HTMLButtonElement;
  let openState = true;
  let swipeHandleEnabled = true;
  let onSwipeDismiss = vi.fn<() => void>();
  let controller: SheetSwipeController;
  let advanceTime = (_ms: number): void => undefined;

  const dispatchTouchOn = (
    target: HTMLElement,
    type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
    clientY: number,
    cancelable = true,
    hasSecondFinger = false
  ): Event => {
    const event = new Event(type, { bubbles: true, cancelable, composed: true });
    const touch = { identifier: 1, clientX: 20, clientY };
    const isLifted = type === 'touchend' || type === 'touchcancel';
    Object.defineProperties(event, {
      changedTouches: { value: [touch] },
      touches: {
        value: [
          ...(isLifted ? [] : [touch]),
          ...(hasSecondFinger ? [{ identifier: 2, clientX: 80, clientY: 100 }] : []),
        ],
      },
    });
    target.dispatchEvent(event);
    return event;
  };

  const dispatchTransitionEnd = (target: HTMLElement, propertyName: string): void => {
    const event = new Event('transitionend', { bubbles: true });
    Object.defineProperty(event, 'propertyName', { value: propertyName });
    target.dispatchEvent(event);
  };

  const dispatchPointer = (
    type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
    clientY: number,
    buttons = 1,
    clientX = 20
  ): PointerEvent => {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 7,
      isPrimary: true,
      button: 0,
      buttons,
      clientX,
      clientY,
    });
    swipeHandle.dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    dialog = document.createElement('dialog');
    scroller = document.createElement('div');
    sheet = document.createElement('div');
    sheet.getBoundingClientRect = () => ({ height: 400 }) as DOMRect;
    swipeHandle = document.createElement('button');
    swipeHandle.setPointerCapture = vi.fn();
    sheet.appendChild(swipeHandle);
    scroller.appendChild(sheet);
    dialog.appendChild(scroller);
    document.body.appendChild(dialog);

    openState = true;
    swipeHandleEnabled = true;
    onSwipeDismiss = vi.fn<() => void>();

    let now = 1_000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    advanceTime = (ms: number) => {
      now += ms;
    };

    controller = createSheetSwipeController({
      getDialog: () => dialog,
      getScroller: () => scroller,
      getSheet: () => sheet,
      getSwipeHandle: () => swipeHandle,
      isOpen: () => openState,
      hasSwipeHandle: () => swipeHandleEnabled,
      onSwipeDismiss,
    });
    controller.sync();
  });

  afterEach(() => {
    controller.destroy();
    dialog.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('should attach DOM listeners only while open and swipeHandle is enabled, and detach on close or destroy', () => {
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(100);
    const move = dispatchTouchOn(sheet, 'touchmove', 220);

    expect(move.defaultPrevented).toBe(true);
    expect(sheet.style.transform).toBe('translate3d(0px, 120px, 0px)');
    expect(dialog.style.backgroundColor).toContain('color-mix');

    dispatchTouchOn(sheet, 'touchend', 220);
    expect(onSwipeDismiss).toHaveBeenCalledTimes(1);

    openState = false;
    controller.sync();
    expect(sheet.style.transform).toBe('translate3d(0px, 100%, 0px)');
    expect(dialog.style.backgroundColor).toBe('');

    // Listeners are detached while closed
    onSwipeDismiss.mockClear();
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(100);
    dispatchTouchOn(sheet, 'touchmove', 260);
    dispatchTouchOn(sheet, 'touchend', 260);
    expect(onSwipeDismiss).not.toHaveBeenCalled();
  });

  it('should clear inline drag styles and cancel the gesture if the sheet closes mid-drag', () => {
    dispatchPointer('pointerdown', 100);
    expect(swipeHandle.setPointerCapture).toHaveBeenCalledWith(7);
    advanceTime(50);
    dispatchPointer('pointermove', 160);

    expect(sheet.style.transition).toBe('none');
    expect(dialog.style.transition).toBe('none');
    expect(dialog.style.backgroundColor).toContain('color-mix');

    // Sheet closes externally (e.g. Escape) before pointerup
    openState = false;
    controller.sync();

    expect(sheet.style.transition).toBe('');
    expect(sheet.style.transform).toBe('');
    expect(dialog.style.transition).toBe('');
    expect(dialog.style.backgroundColor).toBe('');

    dispatchPointer('pointerup', 280, 0);
    expect(onSwipeDismiss).not.toHaveBeenCalled();
  });

  it('should swallow the click that ends a handle drag, but not a later tap or keyboard activation', () => {
    const clickSpy = vi.fn();
    swipeHandle.addEventListener('click', clickSpy);
    const click = (detail: number): void => {
      swipeHandle.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));
    };

    dispatchPointer('pointerdown', 100);
    advanceTime(200);
    dispatchPointer('pointermove', 130);
    dispatchPointer('pointerup', 130, 0);
    expect(onSwipeDismiss).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');

    click(0);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    click(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    dispatchPointer('pointerdown', 100);
    dispatchPointer('pointerup', 100, 0);
    click(1);
    expect(clickSpy).toHaveBeenCalledTimes(2);

    // Upward and horizontal drags never move the sheet, but must not close it through their trailing click either
    dispatchPointer('pointerdown', 100);
    dispatchPointer('pointermove', 60);
    dispatchPointer('pointerup', 60, 0);
    expect(sheet.style.transform).toBe('');
    click(1);
    expect(clickSpy).toHaveBeenCalledTimes(2);

    dispatchPointer('pointerdown', 100);
    dispatchPointer('pointermove', 100, 1, 80);
    dispatchPointer('pointerup', 100, 0, 80);
    click(1);
    expect(clickSpy).toHaveBeenCalledTimes(2);

    // Jitter below the 8px start threshold is still a tap
    dispatchPointer('pointerdown', 100);
    dispatchPointer('pointermove', 104);
    dispatchPointer('pointerup', 104, 0);
    click(1);
    expect(clickSpy).toHaveBeenCalledTimes(3);
  });

  it('should not swallow subsequent button clicks after a short touch drag', () => {
    const innerButton = document.createElement('button');
    const clickSpy = vi.fn();
    innerButton.addEventListener('click', clickSpy);
    sheet.appendChild(innerButton);

    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(200);
    dispatchTouchOn(sheet, 'touchmove', 120);
    dispatchTouchOn(sheet, 'touchend', 120);

    expect(onSwipeDismiss).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');

    innerButton.click();
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('should decay flick velocity when the user pauses before lifting their finger', () => {
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(30);
    // 30px in 30ms => 1.0 px/ms (fast flick, but short distance < 100px)
    dispatchTouchOn(sheet, 'touchmove', 130);
    // User holds still for 200ms (> 64ms decay window) before lifting
    advanceTime(200);
    dispatchTouchOn(sheet, 'touchend', 130);

    expect(onSwipeDismiss).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');
  });

  it('should snap back on touchcancel, pointercancel, a missed pointer release, scroll lock, and consumer veto', () => {
    // Scroll lock blocks immediate touch drag
    scroller.dispatchEvent(new Event('scroll'));
    advanceTime(40);
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(50);
    dispatchTouchOn(sheet, 'touchmove', 250);
    dispatchTouchOn(sheet, 'touchend', 250);
    expect(onSwipeDismiss).not.toHaveBeenCalled();

    // Advance past 100ms scroll lock; touchcancel snaps back
    advanceTime(200);
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(50);
    dispatchTouchOn(sheet, 'touchmove', 220);
    expect(sheet.style.transform).toBe('translate3d(0px, 120px, 0px)');
    dispatchTouchOn(sheet, 'touchcancel', 220);
    expect(onSwipeDismiss).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');

    // pointercancel during a handle drag snaps back
    dispatchPointer('pointerdown', 100);
    advanceTime(50);
    dispatchPointer('pointermove', 180);
    expect(sheet.style.transform).toBe('translate3d(0px, 80px, 0px)');
    dispatchPointer('pointercancel', 180, 0);
    expect(sheet.style.transform).toBe('');

    // A move without pressed buttons (release missed, e.g. after window blur) snaps back
    dispatchPointer('pointerdown', 100);
    advanceTime(50);
    dispatchPointer('pointermove', 280);
    dispatchPointer('pointermove', 280, 0);
    expect(onSwipeDismiss).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');

    // Consumer veto (sheet stays open across 2 animation frames) snaps back
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(80);
    dispatchTouchOn(sheet, 'touchmove', 260);
    dispatchTouchOn(sheet, 'touchend', 260);
    expect(onSwipeDismiss).toHaveBeenCalledTimes(1);
    frames.at(-1)?.(0);
    frames.at(-1)?.(0);
    expect(sheet.style.transform).toBe('');
    expect(dialog.style.backgroundColor).toBe('');
  });

  it('should consume only the backdrop transition of a snap-back or veto, not one of an open or close', () => {
    const backdropTransition = (target: EventTarget = dialog, propertyName = 'background-color'): TransitionEvent => {
      const event = new Event('transitionend') as TransitionEvent;
      Object.defineProperties(event, { target: { value: target }, propertyName: { value: propertyName } });
      return event;
    };
    const drag = (distance: number): void => {
      dispatchTouchOn(sheet, 'touchstart', 100);
      advanceTime(200);
      dispatchTouchOn(sheet, 'touchmove', 100 + distance);
      dispatchTouchOn(sheet, 'touchend', 100 + distance);
    };

    expect(controller.consumeRecoveryTransition(backdropTransition())).toBe(false);

    drag(20);
    expect(controller.consumeRecoveryTransition(backdropTransition(sheet))).toBe(false);
    expect(controller.consumeRecoveryTransition(backdropTransition(dialog, 'transform'))).toBe(false);
    expect(controller.consumeRecoveryTransition(backdropTransition())).toBe(true);
    expect(controller.consumeRecoveryTransition(backdropTransition())).toBe(false);

    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    drag(260);
    expect(onSwipeDismiss).toHaveBeenCalledTimes(1);
    frames.at(-1)?.(0);
    frames.at(-1)?.(0);
    expect(controller.consumeRecoveryTransition(backdropTransition())).toBe(true);

    // A recovery transition that never ends (e.g. interrupted) must not swallow the next close or open
    drag(20);
    openState = false;
    controller.sync();
    expect(controller.consumeRecoveryTransition(backdropTransition())).toBe(false);
  });

  it('should restore an open sheet when swipeHandle is disabled mid-drag or while a swipe dismiss is pending', () => {
    dispatchPointer('pointerdown', 100);
    advanceTime(50);
    dispatchPointer('pointermove', 180);
    expect(sheet.style.transform).toBe('translate3d(0px, 80px, 0px)');

    swipeHandleEnabled = false;
    controller.sync();
    expect(sheet.style.transition).toBe('');
    expect(sheet.style.transform).toBe('');
    expect(dialog.style.transition).toBe('');
    expect(dialog.style.backgroundColor).toBe('');

    swipeHandleEnabled = true;
    controller.sync();
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(80);
    dispatchTouchOn(sheet, 'touchmove', 260);
    dispatchTouchOn(sheet, 'touchend', 260);
    expect(onSwipeDismiss).toHaveBeenCalledTimes(1);
    expect(sheet.style.transform).toBe('translate3d(0px, 160px, 0px)');

    swipeHandleEnabled = false;
    controller.sync();
    expect(sheet.style.transform).toBe('');
    expect(dialog.style.backgroundColor).toBe('');
  });

  it('should leave a multi-touch gesture such as pinch zoom to the browser and snap back a drag that a second finger joins', () => {
    // A second finger joins before the drag has started
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(50);
    const pinch = dispatchTouchOn(sheet, 'touchmove', 220, true, true);
    expect(pinch.defaultPrevented).toBe(false);
    expect(sheet.style.transform).toBe('');

    // The gesture is over, so the first finger does not pick it up again once it is alone
    const move = dispatchTouchOn(sheet, 'touchmove', 260);
    expect(move.defaultPrevented).toBe(false);
    expect(sheet.style.transform).toBe('');
    dispatchTouchOn(sheet, 'touchend', 260);

    // A second finger joins mid-drag
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(50);
    dispatchTouchOn(sheet, 'touchmove', 260);
    expect(sheet.style.transform).toBe('translate3d(0px, 160px, 0px)');
    dispatchTouchOn(sheet, 'touchstart', 100, true, true);
    expect(sheet.style.transform).toBe('');
    expect(dialog.style.backgroundColor).toBe('');
    dispatchTouchOn(sheet, 'touchend', 260);

    // Both fingers are down from the start
    dispatchTouchOn(sheet, 'touchstart', 100, true, true);
    advanceTime(50);
    dispatchTouchOn(sheet, 'touchmove', 260);
    expect(sheet.style.transform).toBe('');
    dispatchTouchOn(sheet, 'touchend', 260);

    expect(onSwipeDismiss).not.toHaveBeenCalled();
  });

  it('should drop the glide-out transform once the closed sheet has glided out, on a reopen and on destroy', () => {
    const swipeClosed = (): void => {
      dispatchTouchOn(sheet, 'touchstart', 100);
      advanceTime(80);
      dispatchTouchOn(sheet, 'touchmove', 260);
      dispatchTouchOn(sheet, 'touchend', 260);
      openState = false;
      controller.sync();
      expect(sheet.style.transform).toBe('translate3d(0px, 100%, 0px)');
    };

    // Only the transform transition of the sheet itself ends the glide-out
    swipeClosed();
    dispatchTransitionEnd(sheet, 'opacity');
    dispatchTransitionEnd(swipeHandle, 'transform');
    expect(sheet.style.transform).toBe('translate3d(0px, 100%, 0px)');
    dispatchTransitionEnd(sheet, 'transform');
    expect(sheet.style.transform).toBe('');

    // Reopened before the glide-out has ended
    openState = true;
    controller.sync();
    swipeClosed();
    openState = true;
    controller.sync();
    expect(sheet.style.transform).toBe('');
    sheet.style.transform = 'none';
    dispatchTransitionEnd(sheet, 'transform');
    expect(sheet.style.transform).toBe('none');

    // Disconnected before the glide-out has ended
    sheet.style.transform = '';
    swipeClosed();
    controller.destroy();
    expect(sheet.style.transform).toBe('');
  });

  it('should keep the glide-out styles when swipeHandle is disabled after a swipe dismiss closed the sheet', () => {
    dispatchTouchOn(sheet, 'touchstart', 100);
    advanceTime(80);
    dispatchTouchOn(sheet, 'touchmove', 260);
    dispatchTouchOn(sheet, 'touchend', 260);
    openState = false;
    controller.sync();
    expect(sheet.style.transform).toBe('translate3d(0px, 100%, 0px)');

    swipeHandleEnabled = false;
    controller.sync();
    expect(sheet.style.transform).toBe('translate3d(0px, 100%, 0px)');
  });

  describe('scrollable overflow of a displaced sheet', () => {
    const flushPromises = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

    const dragAndRelease = (distance: number): void => {
      dispatchTouchOn(sheet, 'touchstart', 100);
      advanceTime(200);
      dispatchTouchOn(sheet, 'touchmove', 100 + distance);
      dispatchTouchOn(sheet, 'touchend', 100 + distance);
    };

    /** A sheet that ends at the bottom edge of the scroller. Returns the `overflow-y` of each layout that is forced. */
    const withScrollerMetrics = (scrollHeight: number): string[] => {
      const overflowYOfLayouts: string[] = [];
      Object.defineProperties(scroller, {
        clientHeight: { configurable: true, value: 400 },
        scrollHeight: { configurable: true, value: scrollHeight },
      });
      Object.defineProperties(sheet, {
        offsetTop: { configurable: true, value: 160 },
        offsetHeight: { configurable: true, value: 240 },
      });
      scroller.getBoundingClientRect = () => {
        overflowYOfLayouts.push(scroller.style.overflowY);
        return {} as DOMRect;
      };
      return overflowYOfLayouts;
    };

    const withSnapBackTransition = (): { end: () => void; cancel: () => void } => {
      const { promise: finished, resolve, reject } = Promise.withResolvers<Animation>();
      sheet.getAnimations = () => [{ finished } as Animation];
      return { end: () => resolve({} as Animation), cancel: () => reject(new DOMException('', 'AbortError')) };
    };

    it('should lay out the scroller again after a snap-back when it still has the overflow of the displaced sheet', async () => {
      const overflowYOfLayouts = withScrollerMetrics(420);
      dragAndRelease(20);
      await flushPromises();

      expect(onSwipeDismiss).not.toHaveBeenCalled();
      expect(overflowYOfLayouts).toEqual(['hidden']);
      expect(scroller.style.overflowY).toBe('');
    });

    it('should leave the scroller alone when it has no overflow beyond the sheet', async () => {
      // A sheet that fits
      let overflowYOfLayouts = withScrollerMetrics(400);
      dragAndRelease(20);
      await flushPromises();
      expect(overflowYOfLayouts).toEqual([]);

      // A sheet that is taller than the scroller
      overflowYOfLayouts = withScrollerMetrics(900);
      Object.defineProperty(sheet, 'offsetHeight', { configurable: true, value: 740 });
      dragAndRelease(20);
      await flushPromises();
      expect(overflowYOfLayouts).toEqual([]);
    });

    it('should wait for the snap-back transition, as a layout during it leaves overflow behind as well', async () => {
      const overflowYOfLayouts = withScrollerMetrics(420);
      const snapBack = withSnapBackTransition();
      dragAndRelease(20);
      await flushPromises();
      expect(overflowYOfLayouts).toEqual([]);

      snapBack.end();
      await flushPromises();
      expect(overflowYOfLayouts).toEqual(['hidden']);
      expect(scroller.style.overflowY).toBe('');
    });

    it('should lay out the scroller again after a veto and after swipeHandle is disabled mid-drag', async () => {
      const overflowYOfLayouts = withScrollerMetrics(420);
      const frames: FrameRequestCallback[] = [];
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        frames.push(cb);
        return frames.length;
      });
      dragAndRelease(160);
      expect(onSwipeDismiss).toHaveBeenCalledTimes(1);
      await flushPromises();
      expect(overflowYOfLayouts).toEqual([]);

      frames.at(-1)?.(0);
      frames.at(-1)?.(0);
      await flushPromises();
      expect(overflowYOfLayouts).toEqual(['hidden']);

      overflowYOfLayouts.length = 0;
      dispatchTouchOn(sheet, 'touchstart', 100);
      advanceTime(200);
      dispatchTouchOn(sheet, 'touchmove', 120);
      swipeHandleEnabled = false;
      controller.sync();
      await flushPromises();
      expect(overflowYOfLayouts).toEqual(['hidden']);
    });

    it('should not lay out the scroller while the sheet is displaced again or once it is closed', async () => {
      const overflowYOfLayouts = withScrollerMetrics(420);
      // No veto check, the sheet stays displaced until the consumer decides
      vi.stubGlobal('requestAnimationFrame', () => 0);

      // The next drag cancels the snap-back
      let snapBack = withSnapBackTransition();
      dragAndRelease(20);
      dispatchTouchOn(sheet, 'touchstart', 100);
      advanceTime(200);
      dispatchTouchOn(sheet, 'touchmove', 120);
      snapBack.cancel();
      await flushPromises();
      expect(overflowYOfLayouts).toEqual([]);

      // The sheet waits for the consumer to close it
      snapBack = withSnapBackTransition();
      dispatchTouchOn(sheet, 'touchcancel', 120);
      dragAndRelease(160);
      expect(onSwipeDismiss).toHaveBeenCalledTimes(1);
      snapBack.cancel();
      await flushPromises();
      expect(overflowYOfLayouts).toEqual([]);

      // The sheet closes during the snap-back
      openState = false;
      controller.sync();
      openState = true;
      controller.sync();
      snapBack = withSnapBackTransition();
      dragAndRelease(20);
      openState = false;
      controller.sync();
      snapBack.cancel();
      await flushPromises();
      expect(overflowYOfLayouts).toEqual([]);
    });
  });
});
