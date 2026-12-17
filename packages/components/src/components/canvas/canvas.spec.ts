import { afterEach, describe, expect, it, vi } from 'vitest';
import { Canvas } from './canvas';
import * as canvasUtils from './canvas-utils';

const initComponent = (): Canvas => {
  const component = new Canvas();
  component.host = document.createElement('p-canvas');
  component.host.attachShadow({ mode: 'open' });
  return component;
};

afterEach(() => {
  document.body.innerHTML = '';
});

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

describe('focus of a sidebar that closes', () => {
  // both sidebars open and rendered, each with a link that can take the focus
  const initOpenComponent = (): { component: Canvas; linkStart: HTMLElement; linkEnd: HTMLElement } => {
    const component = initComponent();
    component.sidebarStartOpen = true;
    component.sidebarEndOpen = true;
    component['header'] = document.createElement('header');
    component['sidebarStartToggle'] = document.createElement('button');
    const [sidebarStart, sidebarEnd] = [document.createElement('aside'), document.createElement('aside')];
    const [linkStart, linkEnd] = [document.createElement('a'), document.createElement('a')];
    for (const [sidebar, link] of [
      [sidebarStart, linkStart],
      [sidebarEnd, linkEnd],
    ]) {
      link.setAttribute('href', '#');
      sidebar.append(link);
    }
    component['sidebarStart'] = sidebarStart;
    component['sidebarEnd'] = sidebarEnd;
    component.host.shadowRoot.append(sidebarStart, sidebarEnd);
    document.body.append(component.host);
    return { component, linkStart, linkEnd };
  };

  // like Stencil: the props have changed when componentWillUpdate runs, the DOM has not
  const update = (component: Canvas, change: () => void): void => {
    change();
    component.componentWillUpdate();
    component.componentDidUpdate();
  };

  it('should move to the toggle in the header when the start sidebar closes while it has the focus', () => {
    const { component, linkStart } = initOpenComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    linkStart.focus();

    update(component, () => (component.sidebarStartOpen = false));

    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([
      component['sidebarStartToggle'],
      component['header'],
    ]);
  });

  it('should move to the header when the end sidebar closes while it has the focus', () => {
    const { component, linkEnd } = initOpenComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    linkEnd.focus();

    update(component, () => (component.sidebarEndOpen = false));

    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([component['header']]);
  });

  it('should not move when a sidebar closes that does not have the focus', () => {
    const { component, linkEnd } = initOpenComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    linkEnd.focus();

    update(component, () => (component.sidebarStartOpen = false));

    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
  });

  it('should not move on an update that leaves the focused sidebar open', () => {
    const { component, linkStart } = initOpenComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    linkStart.focus();

    update(component, () => (component.background = 'surface'));

    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
  });

  it('should not throw without an end sidebar', () => {
    const { component } = initOpenComponent();
    component['sidebarEnd'] = undefined;

    expect(() => update(component, () => (component.sidebarEndOpen = false))).not.toThrow();
  });
});
