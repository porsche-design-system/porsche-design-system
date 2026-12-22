import { afterEach, describe, expect, it, vi } from 'vitest';
import { Drilldown } from './drilldown';

const initComponent = (): Drilldown => {
  const component = new Drilldown();
  component.host = document.createElement('p-drilldown');
  component.host.attachShadow({ mode: 'open' });
  const dialog = document.createElement('dialog');
  dialog.showModal = vi.fn(() => {
    dialog.open = true;
  });
  dialog.close = vi.fn(() => {
    dialog.open = false;
  });
  component['dialog'] = dialog;
  return component;
};

const createItem = (identifier: string | undefined): HTMLElement => {
  const item = document.createElement('p-drilldown-item');
  (item as any).identifier = identifier;
  return item;
};

describe('body scroll lock', () => {
  let component: Drilldown;

  // only a connected host holds the lock
  const initConnectedComponent = (): void => {
    component = initComponent();
    document.body.append(component.host);
  };

  afterEach(() => {
    component.disconnectedCallback(); // releases the lock
    component.host.remove();
  });

  it('should lock body scrolling when opened', () => {
    initConnectedComponent();

    component.openChangeHandler(true);

    expect(getComputedStyle(document.body).overflow).toBe('hidden');
  });

  it('should unlock body scrolling when closed', () => {
    initConnectedComponent();
    component.openChangeHandler(true);

    component.openChangeHandler(false);

    expect(getComputedStyle(document.body).overflow).toBe('visible');
  });
});

describe('native dialog visibility', () => {
  it('should open the native dialog exactly once while open', () => {
    const component = initComponent();
    component.open = true;

    component.componentDidRender();
    component.componentDidRender();

    expect(component['dialog'].showModal).toHaveBeenCalledTimes(1);
  });

  it('should open the native dialog as a modal again and lock the page when it is connected again while open', () => {
    const component = initComponent();
    document.body.append(component.host);
    component.open = true;
    component.openChangeHandler(true);
    component.componentDidRender();
    component.disconnectedCallback();
    expect(getComputedStyle(document.body).overflow).toBe('visible');

    component.connectedCallback();

    // the browser leaves `open` on a dialog it has taken out of the top layer
    expect(component['dialog'].close).toHaveBeenCalledTimes(1);
    expect(component['dialog'].showModal).toHaveBeenCalledTimes(2);
    expect(getComputedStyle(document.body).overflow).toBe('hidden');

    component.disconnectedCallback();
    component.host.remove();
  });

  it('should close the native dialog when open becomes false', () => {
    const component = initComponent();
    component.open = true;
    component.componentDidRender();
    component.open = false;

    component.componentDidRender();

    expect(component['dialog'].close).toHaveBeenCalledTimes(1);
  });
});

describe('internal update re-emit', () => {
  it('should re-emit internal item updates as public update event and stop their propagation', () => {
    const component = initComponent();
    const emitSpy = vi.fn();
    component.update = { emit: emitSpy } as any;
    const event = new CustomEvent('internalUpdate', { bubbles: true, detail: { activeIdentifier: 'item-2' } });
    const stopPropagationSpy = vi.spyOn(event, 'stopPropagation');

    component.onInternalUpdate(event as any);

    expect(stopPropagationSpy).toHaveBeenCalled();
    expect(emitSpy).toHaveBeenCalledWith({ activeIdentifier: 'item-2' });
  });

  it('should emit update with undefined identifier when the secondary drawer close is requested', () => {
    const component = initComponent();
    const emitSpy = vi.fn();
    component.update = { emit: emitSpy } as any;

    component['emitCloseSecondaryUpdate']();

    expect(emitSpy).toHaveBeenCalledWith({ activeIdentifier: undefined });
  });
});

describe('dismiss', () => {
  it('should emit dismiss with reason dismiss-button when the dismiss button is activated', () => {
    const component = initComponent();
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;

    component['onDismissButtonClick']();

    expect(emitSpy).toHaveBeenCalledWith({ reason: 'dismiss-button' });
  });

  it('should emit dismiss with reason escape on ESC (dialog cancel) and prevent native close', () => {
    const component = initComponent();
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;
    const event = new Event('cancel', { cancelable: true });

    component['onCancelDialog'](event);

    expect(event.defaultPrevented).toBe(true);
    expect(emitSpy).toHaveBeenCalledWith({ reason: 'escape' });
  });

  it('should not emit dismiss and not prevent default when cancel bubbles up from slotted content', () => {
    const component = initComponent();
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;
    const dialog = document.createElement('dialog');
    const input = document.createElement('input');
    input.type = 'file';
    dialog.append(input);
    dialog.addEventListener('cancel', component['onCancelDialog']);
    const event = new Event('cancel', { bubbles: true, cancelable: true });

    input.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('should emit dismiss with reason backdrop on backdrop click', () => {
    const component = initComponent();
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;

    component['onMouseDownDialog']({ target: { tagName: 'DIALOG' } } as any);
    component['onClickDialog']({ target: { tagName: 'DIALOG' } } as any);

    expect(emitSpy).toHaveBeenCalledWith({ reason: 'backdrop' });
  });

  it('should not emit dismiss when the pointer went down inside the drawer', () => {
    const component = initComponent();
    const emitSpy = vi.fn();
    component.dismiss = { emit: emitSpy } as any;

    component['onMouseDownDialog']({ target: { tagName: 'DIV' } } as any);
    component['onClickDialog']({ target: { tagName: 'DIALOG' } } as any);

    expect(emitSpy).not.toHaveBeenCalled();
  });
});

describe('initial item state', () => {
  it('should collect drilldown items and stay primary without an active identifier', () => {
    const component = initComponent();
    component.host.appendChild(createItem('a'));
    component.host.appendChild(createItem('b'));

    component.componentWillLoad();

    expect(component['drilldownItemElements']).toHaveLength(2);
    expect(component['primary']).toBe(true);
  });

  it('should mark the active item secondary on load', () => {
    const component = initComponent();
    const itemA = createItem('a');
    component.host.appendChild(itemA);
    component.activeIdentifier = 'a';

    component.componentWillLoad();

    expect((itemA as any).secondary).toBe(true);
    expect(component['primary']).toBe(true);
  });

  it('should not mark an item without identifier secondary on load without an active identifier', () => {
    const component = initComponent();
    const itemA = createItem(undefined);
    component.host.appendChild(itemA);

    component.componentWillLoad();

    expect((itemA as any).secondary).toBeFalsy();
    expect(component['primary']).toBe(true);
  });
});

describe('secondary drawer visibility on load', () => {
  it('should hide the secondary drawer when the active identifier matches no item yet', () => {
    const component = initComponent();
    component.host.appendChild(createItem(undefined));
    component.activeIdentifier = 'a';

    component.componentWillLoad();

    expect(component['isSecondaryDrawerVisible']).toBe(false);
  });

  it('should show the secondary drawer when the active identifier matches an item', () => {
    const component = initComponent();
    component.host.appendChild(createItem('a'));
    component.activeIdentifier = 'a';

    component.componentWillLoad();

    expect(component['isSecondaryDrawerVisible']).toBe(true);
  });
});

describe('item identifier change', () => {
  it('should stop propagation of the internal event', () => {
    const component = initComponent();
    const event = new CustomEvent('internalDrilldownItemIdentifierChange', { bubbles: true });
    const stopPropagationSpy = vi.spyOn(event, 'stopPropagation');

    component.itemIdentifierChangeHandler(event);

    expect(stopPropagationSpy).toHaveBeenCalled();
  });

  it('should mark the item secondary whose identifier is set to the active identifier after load', () => {
    const component = initComponent();
    const itemA = createItem('a');
    const itemB = createItem(undefined);
    component.host.append(itemA, itemB);
    component.activeIdentifier = 'b';
    component.componentWillLoad();

    (itemB as any).identifier = 'b';
    component.itemIdentifierChangeHandler(new CustomEvent('internalDrilldownItemIdentifierChange'));

    expect((itemA as any).secondary).toBeFalsy();
    expect((itemB as any).secondary).toBe(true);
    expect(component['primary']).toBe(true);
    expect(component['isSecondaryDrawerVisible']).toBe(true);
  });

  it('should leave the primary level when the identifier of a nested item is set to the active identifier after load', () => {
    const component = initComponent();
    const itemA = createItem('a');
    const nestedItem = createItem(undefined);
    itemA.appendChild(nestedItem);
    component.host.appendChild(itemA);
    component.activeIdentifier = 'a-1';
    component.componentWillLoad();

    (nestedItem as any).identifier = 'a-1';
    component.itemIdentifierChangeHandler(new CustomEvent('internalDrilldownItemIdentifierChange'));

    expect((nestedItem as any).secondary).toBe(true);
    expect((itemA as any).primary).toBe(true);
    expect(component['primary']).toBe(false);
  });

  it('should clear the previously active item when its identifier no longer matches the active identifier', () => {
    const component = initComponent();
    const itemA = createItem('a');
    component.host.appendChild(itemA);
    component.activeIdentifier = 'a';
    component.componentWillLoad();

    (itemA as any).identifier = 'x';
    component.itemIdentifierChangeHandler(new CustomEvent('internalDrilldownItemIdentifierChange'));

    expect((itemA as any).secondary).toBe(false);
    expect(component['primary']).toBe(true);
    expect(component['isSecondaryDrawerVisible']).toBe(false);
  });
});

describe('active item change', () => {
  it('should mark the newly active item secondary (desktop)', async () => {
    const component = initComponent();
    component['isDesktop'] = true;
    component['drawer'] = { animate: vi.fn(() => ({ finished: Promise.resolve() })) } as any;
    const itemA = createItem('a');
    component.host.appendChild(itemA);
    component['drilldownItemElements'] = [itemA] as any;
    component.activeIdentifier = 'a';

    await component.activeIdentifierChangeHandler('a', undefined);

    expect((itemA as any).secondary).toBe(true);
    expect(component['isSecondaryDrawerVisible']).toBe(true);
  });

  it('should clear the previously active item when the secondary drawer closes (desktop)', async () => {
    const component = initComponent();
    component['isDesktop'] = true;
    component['drawer'] = { animate: vi.fn(() => ({ finished: Promise.resolve() })) } as any;
    const itemA = createItem('a');
    (itemA as any).secondary = true;
    component.host.appendChild(itemA);
    component['drilldownItemElements'] = [itemA] as any;
    component.activeIdentifier = undefined;

    await component.activeIdentifierChangeHandler(undefined, 'a');

    expect((itemA as any).secondary).toBe(false);
    expect(component['isSecondaryDrawerVisible']).toBe(false);
    expect(component['primary']).toBe(true);
  });

  it('should activate the newly selected item and deactivate the previously active one', async () => {
    const component = initComponent();
    component['drawer'] = { animate: vi.fn(() => ({ finished: Promise.resolve() })) } as any;
    const itemA = createItem('a');
    const itemB = createItem('b');
    (itemA as any).secondary = true;
    component.host.appendChild(itemA);
    component.host.appendChild(itemB);
    component['drilldownItemElements'] = [itemA, itemB] as any;
    component.activeIdentifier = 'b';

    await component.activeIdentifierChangeHandler('b', 'a');

    expect((itemA as any).secondary).toBe(false);
    expect((itemB as any).secondary).toBe(true);
    expect(component['primary']).toBe(true);
    expect(component['isSecondaryDrawerVisible']).toBe(true);
  });

  it('should leave the primary level when navigating into a nested item', async () => {
    const component = initComponent();
    component['drawer'] = { animate: vi.fn(() => ({ finished: Promise.resolve() })) } as any;
    const itemA = createItem('a');
    const itemB = createItem('b');
    (itemA as any).secondary = true;
    component.host.appendChild(itemA);
    itemA.appendChild(itemB); // itemB lives one level deeper than itemA
    component['drilldownItemElements'] = [itemA, itemB] as any;
    component.activeIdentifier = 'b';

    await component.activeIdentifierChangeHandler('b', 'a');

    expect((itemA as any).secondary).toBe(false);
    expect((itemB as any).secondary).toBe(true);
    expect(component['primary']).toBe(false);
  });

  it('should leave the primary level when navigating into a nested item without a previously active item', async () => {
    const component = initComponent();
    component['isDesktop'] = true;
    component['drawer'] = { animate: vi.fn(() => ({ finished: Promise.resolve() })) } as any;
    const itemA = createItem('a');
    const itemB = createItem('b');
    component.host.appendChild(itemA);
    itemA.appendChild(itemB);
    component['drilldownItemElements'] = [itemA, itemB] as any;
    component.activeIdentifier = 'b';

    await component.activeIdentifierChangeHandler('b', undefined);

    expect((itemB as any).secondary).toBe(true);
    expect((itemA as any).primary).toBe(true);
    expect(component['primary']).toBe(false);
  });

  it('should not revert an item identifier change that arrives while the drawer animates (mobile)', async () => {
    const component = initComponent();
    component['isDesktop'] = false;
    let finishAnimation: () => void;
    const pendingAnimation = new Promise<void>((resolve) => {
      finishAnimation = resolve;
    });
    component['drawer'] = {
      animate: vi.fn(() => ({ finished: Promise.resolve() })).mockReturnValueOnce({ finished: pendingAnimation }),
    } as any;
    const parentItem = createItem('x');
    const itemA = createItem('a');
    const itemB = createItem(undefined);
    parentItem.append(itemA, itemB);
    component.host.appendChild(parentItem);
    component.activeIdentifier = 'a';
    component.componentWillLoad();

    component.activeIdentifier = 'b';
    const transition = component.activeIdentifierChangeHandler('b', 'a');
    (itemB as any).identifier = 'b';
    component.itemIdentifierChangeHandler(new CustomEvent('internalDrilldownItemIdentifierChange'));
    finishAnimation?.();
    await transition;

    expect((itemA as any).secondary).toBe(false);
    expect((itemB as any).secondary).toBe(true);
    expect((parentItem as any).primary).toBe(true);
    expect(component['primary']).toBe(false);
  });
});

// e.g. when a framework sets `activeIdentifier` late, the drawer to animate does not exist yet
describe('active identifier change before the first render', () => {
  it('should resolve the item state without animating when the change arrives after load (mobile)', async () => {
    const component = initComponent();
    component['isDesktop'] = false;
    const itemA = createItem('a');
    component.host.appendChild(itemA);
    component.componentWillLoad();

    component.activeIdentifier = 'a';
    await component.activeIdentifierChangeHandler('a', undefined);

    expect((itemA as any).secondary).toBe(true);
    expect(component['isSecondaryDrawerVisible']).toBe(true);
  });

  it('should leave resolving the item state to load when the change arrives before load (mobile)', async () => {
    const component = initComponent();
    component['isDesktop'] = false;
    const itemA = createItem('a');
    component.host.appendChild(itemA);

    component.activeIdentifier = 'a';
    await component.activeIdentifierChangeHandler('a', undefined);
    component.componentWillLoad();

    expect((itemA as any).secondary).toBe(true);
    expect(component['isSecondaryDrawerVisible']).toBe(true);
  });
});
