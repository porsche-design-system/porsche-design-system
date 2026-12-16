import { describe, expect, it, vi } from 'vitest';
import { Canvas } from './canvas';
import * as canvasUtils from './canvas-utils';

const initComponent = (): Canvas => {
  const component = new Canvas();
  component.host = document.createElement('p-canvas');
  component.host.attachShadow({ mode: 'open' });
  return component;
};

describe('sidebar start toggle', () => {
  it.each([
    [false, true],
    [true, false],
  ])('should emit sidebarStartUpdate toggling open=%s to %s', (sidebarStartOpen, expected) => {
    const component = initComponent();
    component.sidebarStartOpen = sidebarStartOpen;
    const emitSpy = vi.fn();
    component.sidebarStartUpdate = { emit: emitSpy } as any;

    component['toggleSidebarStart']();

    expect(emitSpy).toHaveBeenCalledWith({ open: expected });
  });
});

describe('sidebar end dismiss', () => {
  it('should emit sidebarEndDismiss without payload', () => {
    const component = initComponent();
    const emitSpy = vi.fn();
    component.sidebarEndDismiss = { emit: emitSpy } as any;

    component['onDismissSidebarEnd']();

    expect(emitSpy).toHaveBeenCalledWith();
  });
});

describe('layout switch at breakpoint m', () => {
  it('should observe the media query while connected', () => {
    const component = initComponent();
    const { addEventListener, removeEventListener } = component['matchMediaQueryM'];

    expect(component['matchMediaQueryM'].media).toBe('(min-width: 1000px)');

    component.connectedCallback();
    expect(addEventListener).toHaveBeenCalledWith('change', component['onMediaQueryMChange']);
    expect(removeEventListener).not.toHaveBeenCalled();

    component.disconnectedCallback();
    expect(removeEventListener).toHaveBeenCalledWith('change', component['onMediaQueryMChange']);
  });

  it('should not throw when the media query list cannot be observed, as in jsdom-polyfill', () => {
    const component = initComponent();
    component['matchMediaQueryM'] = { matches: false } as MediaQueryList;

    expect(() => component.connectedCallback()).not.toThrow();
    expect(() => component.disconnectedCallback()).not.toThrow();
  });

  it('should skip the transition of the root element when the media query changes', () => {
    const component = initComponent();
    component['root'] = document.createElement('div');
    const skipTransitionSpy = vi.spyOn(canvasUtils, 'skipTransition');

    component['onMediaQueryMChange']();

    expect(skipTransitionSpy).toHaveBeenCalledWith(component['root']);
  });
});
