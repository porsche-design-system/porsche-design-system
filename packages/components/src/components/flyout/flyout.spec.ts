import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as childrenObserverUtils from '../../utils/children-observer';
import * as dialogUtils from '../../utils/dialog/dialog';
import * as observerUtils from '../../utils/dialog/observer';
import * as domUtils from '../../utils/dom';
import * as setScrollLockUtils from '../../utils/setScrollLock';
import { Flyout } from './flyout';
import * as flyoutUtilsUtils from './flyout-utils';

let component: Flyout;

class MockResizeObserver {
  constructor(callback: any) {
    this.callback = callback;
  }

  public callback: any;

  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = MockResizeObserver;

beforeEach(() => {
  component = new Flyout();
  component.host = document.createElement('p-flyout');
  component['dialog'] = document.createElement('dialog');
  component['scroller'] = document.createElement('div');
  component.host.attachShadow({ mode: 'open' });
});

describe('connectedCallback', () => {
  it('should call observeChildren with correct parameters', () => {
    const spy = vi.spyOn(childrenObserverUtils, 'observeChildren');
    component.connectedCallback();

    expect(spy).toHaveBeenCalledWith(component.host, expect.anything(), undefined, {
      attributes: false,
      childList: true,
      subtree: false,
    });
  });
});

describe('componentWillRender', () => {
  it('should call setScrollLock() with correct parameters if flyout is open', () => {
    const utilsSpy = vi.spyOn(setScrollLockUtils, 'setScrollLock');
    component.open = true;
    component.componentWillRender();

    expect(utilsSpy).toHaveBeenCalledWith(component.host, true);
  });

  it('should call setScrollLock() with correct parameters if flyout is not open', () => {
    const utilsSpy = vi.spyOn(setScrollLockUtils, 'setScrollLock');
    component.open = false;
    component.componentWillRender();

    expect(utilsSpy).toHaveBeenCalledWith(component.host, false);
  });
});

describe('componentDidRender', () => {
  it('should call showDialog() with correct parameters when open', () => {
    const showDialogSpy = vi.spyOn(dialogUtils, 'showDialog').mockReturnValueOnce();
    component.open = true;
    component.componentDidRender();

    expect(showDialogSpy).toHaveBeenCalledWith(component['dialog'], component['scroller']);
  });

  it('should not call showDialog() when closed', () => {
    const showDialogSpy = vi.spyOn(dialogUtils, 'showDialog').mockReturnValueOnce();
    component.open = false;
    component.componentDidRender();

    expect(showDialogSpy).not.toHaveBeenCalled();
  });
});

describe('componentDidLoad', () => {
  it('should call addStickyTopCssVarStyleSheet()', () => {
    const addStickyTopCssVarStyleSheetSpy = vi.spyOn(flyoutUtilsUtils, 'addStickyTopCssVarStyleSheet');
    component.componentDidLoad();
    expect(addStickyTopCssVarStyleSheetSpy).toHaveBeenCalledWith(component.host);
  });
  it('should call updateSlotObserver()', () => {
    const updateSlotObserverSpy = vi.spyOn(component as any, 'updateSlotObserver');
    component.componentDidLoad();
    expect(updateSlotObserverSpy).toHaveBeenCalled();
  });
});

describe('componentDidUpdate', () => {
  it('should call updateSlotObserver()', () => {
    const updateSlotObserverSpy = vi.spyOn(component as any, 'updateSlotObserver');
    component.componentDidUpdate();
    expect(updateSlotObserverSpy).toHaveBeenCalled();
  });
});

describe('disconnectedCallback', () => {
  it('should call setScrollLock() with correct parameters', () => {
    const utilsSpy = vi.spyOn(setScrollLockUtils, 'setScrollLock');
    component.open = true;
    component.disconnectedCallback(); // component gets removed from dom

    expect(utilsSpy).toHaveBeenCalledWith(component.host, false);
  });
  it('should call unobserveChildren() with correct parameters', () => {
    const unobserveChildrenSpy = vi.spyOn(childrenObserverUtils, 'unobserveChildren');
    component.open = true;
    component.disconnectedCallback(); // component gets removed from dom

    expect(unobserveChildrenSpy).toHaveBeenCalledWith(component.host);
  });
});

describe('render', () => {
  it('should call hasNamedSlot() with correct parameters', () => {
    const hasNamedSlotSpy = vi.spyOn(domUtils, 'hasNamedSlot');
    const header = document.createElement('header');
    header.slot = 'heading';
    component.host.appendChild(header);
    component.render();

    expect(hasNamedSlotSpy).toHaveBeenNthCalledWith(1, component.host, 'header');
    expect(hasNamedSlotSpy).toHaveBeenNthCalledWith(2, component.host, 'footer');
    expect(hasNamedSlotSpy).toHaveBeenNthCalledWith(3, component.host, 'sub-footer');
    expect(hasNamedSlotSpy).toHaveBeenCalledTimes(3);
  });
});

describe('updateSlotObserver', () => {
  it('should call observeStickyArea() with correct parameters if hasHeader is true', () => {
    const observeStickyAreaSpy = vi.spyOn(observerUtils, 'observeStickyArea').mockReturnValueOnce();
    component['hasHeader'] = true;
    component['updateSlotObserver']();

    expect(observeStickyAreaSpy).toHaveBeenCalledWith(component['scroller'], component['header']);
  });
  it('should not call observeStickyArea() with if hasHeader is false', () => {
    const observeStickyAreaSpy = vi.spyOn(observerUtils, 'observeStickyArea').mockReturnValueOnce();
    component['hasHeader'] = false;
    component['updateSlotObserver']();

    expect(observeStickyAreaSpy).not.toHaveBeenCalled();
  });
  it('should call observeStickyArea() with correct parameters if hasFooter is true', () => {
    const observeStickyAreaSpy = vi.spyOn(observerUtils, 'observeStickyArea').mockReturnValueOnce();
    component['hasFooter'] = true;
    component['updateSlotObserver']();

    expect(observeStickyAreaSpy).toHaveBeenCalledWith(component['scroller'], component['footer']);
  });
  it('should not call observeStickyArea() with if hasFooter is false', () => {
    const observeStickyAreaSpy = vi.spyOn(observerUtils, 'observeStickyArea').mockReturnValueOnce();
    component['hasFooter'] = false;
    component['updateSlotObserver']();

    expect(observeStickyAreaSpy).not.toHaveBeenCalled();
  });
  it('should call handleUpdateStickyTopCssVar() with correct parameters', () => {
    const handleUpdateStickyTopCssVarSpy = vi
      .spyOn(flyoutUtilsUtils, 'handleUpdateStickyTopCssVar')
      .mockReturnValueOnce();

    component['updateSlotObserver']();

    expect(handleUpdateStickyTopCssVarSpy).toHaveBeenCalledWith(
      component.host,
      component['hasHeader'],
      component['header']
    );
  });
});

describe('body scroll lock', () => {
  // only a connected host holds the lock
  beforeEach(() => {
    document.body.append(component.host);
  });

  afterEach(() => {
    component.disconnectedCallback(); // releases the lock
    component.host.remove();
  });

  it('should lock body scrolling while open', () => {
    component.open = true;
    component.componentWillRender();
    expect(getComputedStyle(document.body).overflow).toBe('hidden');
  });

  it('should unlock body scrolling when closed', () => {
    component.open = true;
    component.componentWillRender();
    component.open = false;
    component.componentWillRender();
    expect(getComputedStyle(document.body).overflow).toBe('visible');
  });

  it('should unlock body scrolling when removed from the DOM while open', () => {
    component.open = true;
    component.componentWillRender();
    component.disconnectedCallback();
    expect(getComputedStyle(document.body).overflow).toBe('visible');
  });
});

describe('dismiss request', () => {
  it('should emit dismiss with reason dismiss-button when the dismiss button is activated', () => {
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;

    component['onDismissButtonClick']();

    expect(emitSpy).toHaveBeenCalledWith({ reason: 'dismiss-button' });
  });

  it('should emit dismiss with reason escape and prevent the native close', () => {
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;
    const event = new Event('cancel', { cancelable: true });

    component['onDialogCancel'](event);

    expect(event.defaultPrevented).toBe(true);
    expect(emitSpy).toHaveBeenCalledWith({ reason: 'escape' });
  });

  it('should emit dismiss with reason backdrop when the backdrop is clicked', () => {
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;

    component['onDialogBackdropClick']({ target: { tagName: 'DIALOG' } } as any);

    expect(emitSpy).toHaveBeenCalledWith({ reason: 'backdrop' });
  });

  it('should not emit dismiss when the pointer went down inside the panel', () => {
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;
    component['isPointerDownInside'] = true;

    component['onDialogBackdropClick']({ target: { tagName: 'DIALOG' } } as any);

    expect(emitSpy).not.toHaveBeenCalled();
  });
});

describe('native dialog control', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    component.disconnectedCallback();
    component.host.remove();
  });

  const stubDialog = (): HTMLDialogElement => {
    const dialog = component['dialog'];
    dialog.showModal = vi.fn(() => {
      dialog.open = true;
    });
    dialog.close = vi.fn(() => {
      dialog.open = false;
    });
    dialog.focus = vi.fn();
    component['scroller'].scrollTo = vi.fn();
    return dialog;
  };

  it('should show the native dialog exactly once while open', () => {
    const dialog = stubDialog();
    component.open = true;

    component.componentDidRender();
    component.componentDidRender();

    expect(dialog.showModal).toHaveBeenCalledTimes(1);
  });

  it('should show the native dialog as a modal again and lock the page when it is connected again while open', () => {
    const dialog = stubDialog();
    document.body.append(component.host);
    component.open = true;
    component.componentWillRender();
    component.componentDidRender();
    component.disconnectedCallback();
    expect(getComputedStyle(document.body).overflow).toBe('visible');

    component.connectedCallback();

    // the browser leaves `open` on a dialog it has taken out of the top layer
    expect(dialog.close).toHaveBeenCalledTimes(1);
    expect(dialog.showModal).toHaveBeenCalledTimes(2);
    expect(getComputedStyle(document.body).overflow).toBe('hidden');
  });

  it('should close the native dialog that was left open when it is connected again while closed', () => {
    vi.useFakeTimers();
    // without the overlay transition, as in Safari and Firefox, the dialog is closed once it has faded out
    vi.stubGlobal('CSS', { supports: () => false });
    const dialog = stubDialog();
    component.open = true;
    component.componentDidRender();
    component.open = false;
    component.componentDidRender();
    component.disconnectedCallback(); // cancels the deferred close
    vi.runAllTimers();
    expect(dialog.open).toBe(true);

    component.connectedCallback();

    expect(dialog.close).toHaveBeenCalledTimes(1);
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
  });

  it('should close the native dialog when open becomes false', () => {
    vi.useFakeTimers();
    const dialog = stubDialog();
    component.open = true;
    component.componentDidRender();
    component.open = false;

    component.componentDidRender();
    vi.runAllTimers();

    expect(dialog.close).toHaveBeenCalledTimes(1);
  });
});
