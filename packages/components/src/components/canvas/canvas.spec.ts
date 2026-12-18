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

// narrow layout with the given sidebars open, as after the first render
const initNarrowComponent = (sidebarStartOpen: boolean, sidebarEndOpen: boolean): Canvas => {
  const component = initComponent();
  component['isNarrowLayout'] = true;
  component.sidebarStartOpen = sidebarStartOpen;
  component.sidebarEndOpen = sidebarEndOpen;
  component.sidebarStartUpdate = { emit: vi.fn() } as any;
  component.sidebarEndDismiss = { emit: vi.fn() } as any;
  component['header'] = document.createElement('header');
  component['sidebarStart'] = document.createElement('aside');
  component['sidebarStartToggle'] = document.createElement('button');
  component['sidebarStartButton'] = document.createElement('button');
  component['sidebarEnd'] = document.createElement('aside');
  component['sidebarEndButton'] = document.createElement('button');
  // a slot, since an element that is not rendered does not take the focus
  component.host.shadowRoot.append(document.createElement('slot'));
  document.body.append(component.host);
  component.componentDidLoad();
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

  it.each([
    [true, false],
    [false, true],
  ])('should for a media query with matches=%s set isNarrowLayout=%s on connect and on change', (matches, expected) => {
    const component = initComponent();
    component['matchMediaQueryM'] = { matches } as MediaQueryList;

    component.connectedCallback();
    expect(component['isNarrowLayout']).toBe(expected);

    component['matchMediaQueryM'] = { matches: !matches } as MediaQueryList;
    component['onMediaQueryMChange']();
    expect(component['isNarrowLayout']).toBe(!expected);
  });
});

describe('sidebar that pushes the page aside in the narrow layout', () => {
  describe('closing by a click on the dimmed page', () => {
    it('should emit sidebarStartUpdate with open=false for the start sidebar', () => {
      const component = initNarrowComponent(true, false);

      component['closePushingSidebar']();

      expect(component.sidebarStartUpdate.emit).toHaveBeenCalledWith({ open: false });
      expect(component.sidebarEndDismiss.emit).not.toHaveBeenCalled();
    });

    it('should emit sidebarEndDismiss for the end sidebar, also while the start sidebar is open', () => {
      const component = initNarrowComponent(true, true);

      component['closePushingSidebar']();

      expect(component.sidebarEndDismiss.emit).toHaveBeenCalledWith();
      expect(component.sidebarStartUpdate.emit).not.toHaveBeenCalled();
    });

    it('should emit nothing in the desktop layout', () => {
      const component = initNarrowComponent(true, true);
      component['isNarrowLayout'] = false;

      component['closePushingSidebar']();

      expect(component.sidebarStartUpdate.emit).not.toHaveBeenCalled();
      expect(component.sidebarEndDismiss.emit).not.toHaveBeenCalled();
    });
  });

  describe('closing by Escape', () => {
    const pressKey = (target: Element, key = 'Escape'): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };

    it('should listen on the document only while a sidebar pushes the page aside', () => {
      const addSpy = vi.spyOn(document, 'addEventListener');
      const removeSpy = vi.spyOn(document, 'removeEventListener');
      const component = initNarrowComponent(true, false);
      expect(addSpy).toHaveBeenCalledExactlyOnceWith('keydown', component['onKeydown']);

      component.sidebarStartOpen = false;
      component.componentWillUpdate();
      component.componentDidUpdate();
      expect(removeSpy).toHaveBeenCalledExactlyOnceWith('keydown', component['onKeydown']);

      component.sidebarStartOpen = true;
      component.componentWillUpdate();
      component.componentDidUpdate();
      component.disconnectedCallback();
      expect(removeSpy).toHaveBeenCalledTimes(2);

      component.connectedCallback();
      expect(addSpy).toHaveBeenCalledTimes(3);
      component.disconnectedCallback();
    });

    it('should not listen on the document without a sidebar pushing the page aside', () => {
      const addSpy = vi.spyOn(document, 'addEventListener');

      initNarrowComponent(false, false);

      expect(addSpy).not.toHaveBeenCalledWith('keydown', expect.anything());
    });

    it('should close the sidebar on Escape from within it and while nothing is focused', () => {
      const component = initNarrowComponent(true, false);
      const link = document.createElement('a');
      component['sidebarStart'].append(link);
      document.body.append(component['sidebarStart']);

      pressKey(link);
      pressKey(document.body);

      expect(component.sidebarStartUpdate.emit).toHaveBeenCalledTimes(2);
      component.disconnectedCallback();
    });

    it('should not close the sidebar on another key, a handled Escape or an Escape from elsewhere', () => {
      const component = initNarrowComponent(true, false);
      const link = document.createElement('a');
      const modal = document.createElement('dialog');
      component['sidebarStart'].append(link);
      document.body.append(component['sidebarStart'], modal);
      link.addEventListener('keydown', (e) => e.key === 'Escape' && e.preventDefault(), { once: true });

      pressKey(link);
      pressKey(link, 'Enter');
      pressKey(modal);

      expect(component.sidebarStartUpdate.emit).not.toHaveBeenCalled();
      component.disconnectedCallback();
    });

    it('should leave Escape to an open overlay in the sidebar', () => {
      const component = initNarrowComponent(true, false);
      const dialog = document.createElement('dialog');
      const button = document.createElement('button');
      dialog.setAttribute('open', '');
      dialog.append(button);
      component['sidebarStart'].append(dialog);
      document.body.append(component['sidebarStart']);

      pressKey(button);
      expect(component.sidebarStartUpdate.emit).not.toHaveBeenCalled();

      dialog.removeAttribute('open');
      pressKey(button);
      expect(component.sidebarStartUpdate.emit).toHaveBeenCalledExactlyOnceWith({ open: false });
      component.disconnectedCallback();
    });
  });

  describe('focus', () => {
    const update = (component: Canvas, change: () => void): void => {
      change();
      component.componentWillUpdate();
      component.componentDidUpdate();
    };

    it('should move to the button of the sidebar that opens and back to what was focused before once it closes', () => {
      const component = initNarrowComponent(false, false);
      const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
      const trigger = document.createElement('button');
      component.host.append(trigger);
      trigger.focus();

      update(component, () => (component.sidebarEndOpen = true));
      expect(focusFirstPossibleSpy).toHaveBeenLastCalledWith([component['sidebarEndButton'], component['sidebarEnd']]);

      update(component, () => (component.sidebarEndOpen = false));
      expect(focusFirstPossibleSpy).toHaveBeenLastCalledWith([trigger, component['header']]);
      expect(focusFirstPossibleSpy).toHaveBeenCalledTimes(2);
    });

    it('should move to the toggle of the start sidebar that opens', () => {
      const component = initNarrowComponent(false, false);
      const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');

      update(component, () => (component.sidebarStartOpen = true));

      expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([
        component['sidebarStartButton'],
        component['sidebarStart'],
      ]);
    });

    it('should fall back to the toggle in the header when the start sidebar closes', () => {
      const component = initNarrowComponent(false, false);
      const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');

      update(component, () => (component.sidebarStartOpen = true));
      update(component, () => (component.sidebarStartOpen = false));

      expect(focusFirstPossibleSpy).toHaveBeenLastCalledWith([
        null,
        component['sidebarStartToggle'],
        component['header'],
      ]);
    });

    it('should keep what was focused before when the end sidebar takes over from the start sidebar', () => {
      const component = initNarrowComponent(false, false);
      const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
      const trigger = document.createElement('button');
      component.host.append(trigger);
      trigger.focus();

      update(component, () => (component.sidebarStartOpen = true));
      trigger.blur();
      update(component, () => (component.sidebarEndOpen = true));
      expect(focusFirstPossibleSpy).toHaveBeenLastCalledWith([component['sidebarEndButton'], component['sidebarEnd']]);

      update(component, () => {
        component.sidebarStartOpen = false;
        component.sidebarEndOpen = false;
      });
      expect(focusFirstPossibleSpy).toHaveBeenLastCalledWith([trigger, component['header']]);
    });

    it('should not move when an element outside the canvas is focused', () => {
      const component = initNarrowComponent(false, false);
      const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
      const outside = document.createElement('button');
      document.body.append(outside);
      outside.focus();

      update(component, () => (component.sidebarStartOpen = true));
      update(component, () => (component.sidebarStartOpen = false));

      expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
    });

    it('should not move when the open sidebar already has the focus or the layout switches to desktop', () => {
      const component = initNarrowComponent(true, false);
      component['isNarrowLayout'] = false;
      component.componentDidLoad();
      const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
      const link = document.createElement('a');
      link.href = '#';
      component['sidebarStart'].append(link);
      component.host.shadowRoot.append(component['sidebarStart']);
      link.focus();

      update(component, () => (component['isNarrowLayout'] = true));
      update(component, () => (component['isNarrowLayout'] = false));

      expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
    });

    it('should not move on an update that leaves the sidebars as they are', () => {
      const component = initNarrowComponent(true, false);
      const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');

      update(component, () => (component.background = 'surface'));

      expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
    });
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
    component.componentDidLoad();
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

    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([undefined, component['header']]);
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

  it('should move to the toggle when the start sidebar closes in the update that switches to the narrow layout', () => {
    const { component, linkStart } = initOpenComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    linkStart.focus();

    update(component, () => {
      component['isNarrowLayout'] = true;
      component.sidebarStartOpen = false;
      component.sidebarEndOpen = false;
    });

    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([
      component['sidebarStartToggle'],
      component['header'],
    ]);
  });

  it('should move once when the sidebar that pushes the page aside closes while it has the focus', () => {
    const { component, linkStart } = initOpenComponent();
    component.sidebarEndOpen = false;
    component['isNarrowLayout'] = true;
    component.componentDidLoad();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    linkStart.focus();

    update(component, () => (component.sidebarStartOpen = false));

    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([
      undefined,
      component['sidebarStartToggle'],
      component['header'],
    ]);
  });

  it('should not throw without an end sidebar', () => {
    const { component } = initOpenComponent();
    component['sidebarEnd'] = undefined;

    expect(() => update(component, () => (component.sidebarEndOpen = false))).not.toThrow();
  });
});

describe('focus of a sidebar that a control of the header opens', () => {
  // desktop layout with both sidebars closed and rendered, and a control in the header and in the main area
  const initClosedComponent = (): {
    component: Canvas;
    headerControl: HTMLElement;
    mainControl: HTMLElement;
    linkEnd: HTMLElement;
  } => {
    const component = initComponent();
    const [header, main] = [document.createElement('header'), document.createElement('main')];
    const [sidebarStart, sidebarEnd] = [document.createElement('aside'), document.createElement('aside')];
    const [headerControl, mainControl] = [document.createElement('button'), document.createElement('button')];
    const [sidebarStartToggle, sidebarStartButton, sidebarEndButton] = [
      document.createElement('button'),
      document.createElement('button'),
      document.createElement('button'),
    ];
    const linkEnd = document.createElement('a');
    linkEnd.setAttribute('href', '#');
    // slotted like the controls of an application
    const [headerSlot, mainSlot] = [document.createElement('slot'), document.createElement('slot')];
    headerSlot.name = 'header-end';
    headerControl.slot = 'header-end';
    header.append(sidebarStartToggle, headerSlot);
    main.append(mainSlot);
    component.host.append(headerControl, mainControl);
    sidebarStart.append(sidebarStartButton);
    sidebarEnd.append(sidebarEndButton, linkEnd);
    component['header'] = header;
    component['sidebarStart'] = sidebarStart;
    component['sidebarStartToggle'] = sidebarStartToggle;
    component['sidebarStartButton'] = sidebarStartButton;
    component['sidebarEnd'] = sidebarEnd;
    component['sidebarEndButton'] = sidebarEndButton;
    component.host.shadowRoot.append(header, sidebarStart, main, sidebarEnd);
    // like the listeners Stencil adds to the host
    component.host.addEventListener('click', (e) => component.onClick(e as MouseEvent), { capture: true });
    component.host.addEventListener('focusout', () => component.onFocusout());
    document.body.append(component.host);
    component.componentDidLoad();
    return { component, headerControl, mainControl, linkEnd };
  };

  // as a key press or a click on the control does
  const activate = (control: HTMLElement): void => {
    control.focus();
    control.click();
  };

  const update = (component: Canvas, change: () => void): void => {
    change();
    component.componentWillUpdate();
    component.componentDidUpdate();
  };

  it('should move to the close button of the end sidebar and back to the control once it closes', () => {
    const { component, headerControl, linkEnd } = initClosedComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    activate(headerControl);

    update(component, () => (component.sidebarEndOpen = true));
    expect(focusFirstPossibleSpy).toHaveBeenLastCalledWith([component['sidebarEndButton'], component['sidebarEnd']]);

    linkEnd.focus();
    update(component, () => (component.sidebarEndOpen = false));
    expect(focusFirstPossibleSpy).toHaveBeenLastCalledWith([headerControl, component['header']]);
    expect(focusFirstPossibleSpy).toHaveBeenCalledTimes(2);
  });

  it('should move to the toggle of the start sidebar', () => {
    const { component, headerControl } = initClosedComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    activate(headerControl);

    update(component, () => (component.sidebarStartOpen = true));

    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([
      component['sidebarStartButton'],
      component['sidebarStart'],
    ]);
  });

  it('should move to the toggle of the start sidebar that opens while its toggle in the header has the focus', () => {
    const { component } = initClosedComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    component['sidebarStartToggle'].focus();

    update(component, () => (component.sidebarStartOpen = true));

    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([
      component['sidebarStartButton'],
      component['sidebarStart'],
    ]);
  });

  it('should not move when the sidebar opens while a control of the header has the focus without being activated', () => {
    const { component, headerControl } = initClosedComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    headerControl.focus();

    update(component, () => {
      component.sidebarStartOpen = true;
      component.sidebarEndOpen = true;
    });

    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
  });

  it('should not move when a control outside the header opens the sidebar', () => {
    const { component, mainControl } = initClosedComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    activate(mainControl);

    update(component, () => (component.sidebarEndOpen = true));

    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
  });

  it('should not move when the control of the header is clicked without taking the focus, as in Safari', () => {
    const { component, headerControl } = initClosedComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    headerControl.click();

    update(component, () => (component.sidebarEndOpen = true));

    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
  });

  it('should not move when the focus has left the control and come back before the sidebar opens', () => {
    const { component, headerControl, mainControl } = initClosedComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    activate(headerControl);
    mainControl.focus();
    headerControl.focus();

    update(component, () => (component.sidebarEndOpen = true));

    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
  });

  it('should not move when the canvas has updated before the sidebar opens', () => {
    const { component, headerControl } = initClosedComponent();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    activate(headerControl);

    update(component, () => (component.background = 'surface'));
    update(component, () => (component.sidebarEndOpen = true));

    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
  });

  it('should not move on an update that leaves the sidebar open', () => {
    const { component, headerControl } = initClosedComponent();
    activate(headerControl);
    update(component, () => (component.sidebarEndOpen = true));
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');
    activate(headerControl);

    update(component, () => (component.background = 'surface'));

    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();
  });

  it('should forget the control when the end sidebar closes without having the focus', () => {
    const { component, headerControl, linkEnd } = initClosedComponent();
    activate(headerControl);
    update(component, () => (component.sidebarEndOpen = true));
    headerControl.focus();
    update(component, () => (component.sidebarEndOpen = false));
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');

    update(component, () => (component.sidebarEndOpen = true));
    linkEnd.focus();
    update(component, () => (component.sidebarEndOpen = false));

    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([null, component['header']]);
  });

  it('should give the focus back to the control when the sidebar closes after the switch to the narrow layout', () => {
    const { component, headerControl, linkEnd } = initClosedComponent();
    activate(headerControl);
    update(component, () => (component.sidebarEndOpen = true));
    linkEnd.focus();
    const focusFirstPossibleSpy = vi.spyOn(canvasUtils, 'focusFirstPossible');

    update(component, () => (component['isNarrowLayout'] = true));
    expect(focusFirstPossibleSpy).not.toHaveBeenCalled();

    update(component, () => (component.sidebarEndOpen = false));
    expect(focusFirstPossibleSpy).toHaveBeenCalledExactlyOnceWith([headerControl, component['header']]);
    component.disconnectedCallback();
  });
});
