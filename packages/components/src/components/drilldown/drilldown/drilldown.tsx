import { breakpointS } from '@porsche-design-system/emotion';
import {
  Component,
  type ComponentShouldUpdateChanges,
  Element,
  Event,
  type EventEmitter,
  forceUpdate,
  h,
  type JSX,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import type { PropTypes, SelectedAriaAttributes } from '../../../types';
import {
  AllowedTypes,
  attachComponentCss,
  getHTMLElementOfKind,
  getPrefixedTagNames,
  hasAnyPropValueChanged,
  parseAndGetAriaAttributes,
  reconnectDialog,
  setScrollLock,
  validateProps,
} from '../../../utils';
import { getComponentCss } from './drilldown-styles';
import {
  DRILLDOWN_ARIA_ATTRIBUTES,
  type DrilldownAriaAttribute,
  type DrilldownDismissEventDetail,
  type DrilldownUpdateEventDetail,
  INTERNAL_UPDATE_EVENT_NAME,
  type Item,
  updateDrilldownItemState,
  validateActiveIdentifier,
} from './drilldown-utils';

const propTypes: PropTypes<typeof Drilldown> = {
  activeIdentifier: AllowedTypes.string,
  open: AllowedTypes.boolean,
  aria: AllowedTypes.aria<DrilldownAriaAttribute>(DRILLDOWN_ARIA_ATTRIBUTES),
};

/**
 * @slot {"name": "", "description": "Default slot to render p-drilldown items." }
 *
 * @controlled {"props": ["open"], "event": "dismiss"}
 * @controlled {"props": ["activeIdentifier"], "event": "update"}
 *
 * @experimental
 */
@Component({
  tag: 'p-drilldown',
  encapsulation: { type: 'shadow', clonable: true },
})
export class Drilldown {
  @Element() public host!: HTMLElement;

  /** Controls whether the drilldown navigation panel is visible. */
  @Prop() public open?: boolean = false;

  /** Sets which `p-drilldown-item` (by `identifier`) is currently expanded to show its sub-navigation level. */
  @Prop() public activeIdentifier?: string | undefined;

  /** Sets ARIA attributes on the drilldown dialog element for improved screen reader accessibility. */
  @Prop() public aria?: SelectedAriaAttributes<DrilldownAriaAttribute>;

  /** Emitted when the user closes the drilldown via the dismiss button, backdrop click, or Escape key. The event detail identifies which of the three was used. */
  @Event({ bubbles: false }) public dismiss?: EventEmitter<DrilldownDismissEventDetail>;

  /** Emitted when the active navigation level changes, with the new `activeIdentifier` in the event detail. */
  @Event({ bubbles: false }) public update?: EventEmitter<DrilldownUpdateEventDetail>;

  @State() private drilldownItemElements: Item[] = [];
  @State() private primary: boolean = true;
  @State() private isSecondaryDrawerVisible: boolean = !!this.activeIdentifier;

  private dialog: HTMLDialogElement;
  private drawer: HTMLDivElement;
  private isDesktop = false;
  // Tracks whether the current pointer gesture started inside the drawer (not on the backdrop). Lets `onClickDialog`
  // skip dismissal when a selection is dragged out of the drawer and released on the backdrop.
  private isPointerDownInside = false;
  private matchMediaQueryS = window.matchMedia(`(min-width: ${breakpointS}px)`);

  @Watch('open')
  public openChangeHandler(isOpen: boolean): void {
    setScrollLock(this.host, isOpen);
  }

  @Watch('activeIdentifier')
  public async activeIdentifierChangeHandler(newVal: string | undefined, oldVal: string | undefined): Promise<void> {
    await this.updateDrilldownState(oldVal, newVal);
  }

  @Listen(INTERNAL_UPDATE_EVENT_NAME)
  public onInternalUpdate(e: CustomEvent<DrilldownUpdateEventDetail>): void {
    e.stopPropagation(); // prevents internal event from bubbling further
    const activeIdentifier = e.detail.activeIdentifier;
    this.update.emit({ activeIdentifier });
  }

  // an item identifier can be set after the drilldown has matched its `activeIdentifier`, e.g. by an Angular binding
  @Listen('internalDrilldownItemIdentifierChange')
  public itemIdentifierChangeHandler(e: Event): void {
    e.stopPropagation();
    this.syncActiveItem();
    forceUpdate(this.host); // re-validates the active identifier against the updated identifiers
  }

  public connectedCallback(): void {
    this.handleMediaQueryS(this.matchMediaQueryS);
    this.matchMediaQueryS.addEventListener('change', this.handleMediaQueryS);
    reconnectDialog(this.host, this.dialog, this.open, () => this.setDialogVisibility(true));
  }

  public async componentWillLoad(): Promise<void> {
    this.defineDrilldownItemElements();
    this.syncActiveItem();
  }

  public componentDidLoad(): void {
    if (this.open) {
      setScrollLock(this.host, true);
      this.setDialogVisibility(true);
    }
  }

  public componentShouldUpdate(changes: ComponentShouldUpdateChanges): boolean {
    return hasAnyPropValueChanged(changes);
  }

  public componentDidRender(): void {
    // showModal needs to be called after render cycle to prepare visibility states of dialog in order to focus the dismiss button correctly
    this.setDialogVisibility(this.open);
  }

  public disconnectedCallback(): void {
    setScrollLock(this.host, false);
    this.matchMediaQueryS.removeEventListener('change', this.handleMediaQueryS);
  }

  public render(): JSX.Element {
    validateProps(this, propTypes);
    validateActiveIdentifier(this, this.drilldownItemElements, this.activeIdentifier);
    attachComponentCss(this.host, getComponentCss, this.open, this.primary, this.isSecondaryDrawerVisible);

    const PrefixedTagNames = getPrefixedTagNames(this.host);

    return (
      <dialog
        inert={!this.open} // prevents focusable elements during fade-out transition + prevents focusable elements within nested open accordion
        ref={(ref) => (this.dialog = ref)}
        {...parseAndGetAriaAttributes(this.aria)}
        onCancel={this.onCancelDialog}
        onMouseDown={this.onMouseDownDialog}
        onClick={this.onClickDialog}
      >
        <div class="drawer" ref={(ref) => (this.drawer = ref)}>
          <PrefixedTagNames.pButtonPure
            class="back"
            type="button"
            size="small"
            alignLabel="end"
            stretch={true}
            icon="arrow-left"
            hideLabel={true}
            onClick={() => this.emitCloseSecondaryUpdate()}
          >
            Back
          </PrefixedTagNames.pButtonPure>
          <PrefixedTagNames.pButton
            class="dismiss-mobile"
            type="button"
            icon="close"
            compact={true}
            variant="secondary"
            hideLabel={true}
            onClick={this.onDismissButtonClick}
          >
            Dismiss drilldown
          </PrefixedTagNames.pButton>
          <PrefixedTagNames.pButton
            class="dismiss-desktop"
            type="button"
            icon="close"
            variant="secondary"
            hideLabel={true}
            onClick={this.onDismissButtonClick}
          >
            Dismiss drilldown
          </PrefixedTagNames.pButton>
          <div class="scroller">
            <slot onSlotchange={this.defineDrilldownItemElements} />
          </div>
        </div>
      </dialog>
    );
  }

  private syncActiveItem(): void {
    // Derives the item states from the current `activeIdentifier` and item identifiers, on load, on an item identifier
    // change and after the transition animation of `updateDrilldownState()`
    // guard, otherwise an item without identifier matches an undefined `activeIdentifier`
    const activeItem =
      this.activeIdentifier !== undefined
        ? this.drilldownItemElements.find((item) => item.identifier === this.activeIdentifier)
        : undefined;
    // looked up by state instead of identifier, since the identifier of the previously active item may have changed
    const previousActiveItem = this.drilldownItemElements.find((item) => item.secondary);

    if (previousActiveItem && previousActiveItem !== activeItem) {
      updateDrilldownItemState(previousActiveItem, false);
    }
    activeItem && updateDrilldownItemState(activeItem, true);
    this.primary = !activeItem || activeItem.parentElement === this.host;
    // based on the resolved item instead of `activeIdentifier`, otherwise an unmatched identifier shows an empty drawer
    this.isSecondaryDrawerVisible = !!activeItem;
  }

  private defineDrilldownItemElements = (): void => {
    this.drilldownItemElements = getHTMLElementOfKind(this.host, 'p-drilldown-item') as Item[];
  };

  private onClickDialog = (e: PointerEvent & { target: HTMLDialogElement }): void => {
    // Skip dismissal when the pointer gesture started inside the drawer (e.g. a text selection dragged out and released
    // on the backdrop). A `click` only fires on the nearest common ancestor of `mousedown`/`mouseup`, so such a gesture
    // retargets the resulting `click` to the backdrop and would otherwise wrongly dismiss. Mirrors `p-popover`.
    const startedInside = this.isPointerDownInside;
    this.isPointerDownInside = false;
    if (!startedInside && e.target.tagName === 'DIALOG') {
      // dismiss dialog when clicked on backdrop
      this.dismissDialog('backdrop');
    }
  };

  private onMouseDownDialog = (e: MouseEvent & { target: HTMLElement }): void => {
    // Record whether the press began inside the drawer (any target other than the `<dialog>` backdrop itself).
    this.isPointerDownInside = e.target.tagName !== 'DIALOG';
  };

  private onCancelDialog = (e: Event): void => {
    // The dialog's own `cancel` does not bubble, but slotted content can send one that does, e.g. an
    // `<input type="file">` whose file picker gets dismissed. That one is not meant for the dialog.
    if (e.target !== e.currentTarget) {
      return;
    }
    // prevent closing the dialog uncontrolled by ESC (only relevant for browsers supporting <dialog/>)
    e.preventDefault();
    this.dismissDialog('escape');
  };

  private onDismissButtonClick = (): void => this.dismissDialog('dismiss-button');

  private dismissDialog = (reason: DrilldownDismissEventDetail['reason']): void => {
    this.dismiss.emit({ reason });
  };

  private setDialogVisibility(isOpen: boolean): void {
    // Only call showModal/close on dialog when state changes
    if (isOpen === true && !this.dialog.open) {
      this.dialog.showModal();
    } else if (isOpen === false && this.dialog.open) {
      this.dialog.close();
    }
  }

  private async updateDrilldownState(oldVal: string | undefined, newVal: string | undefined): Promise<void> {
    // Before the first render, e.g. when a framework sets `activeIdentifier` late, there is no drawer to animate yet
    if (!this.drawer) {
      this.syncActiveItem();
      return;
    }

    // Items are only used to pick the transition, the state is resolved afterwards by syncActiveItem() because
    // activeIdentifier or an item identifier may have changed while the fade out animation was running
    const oldItem = oldVal && this.drilldownItemElements.find((item) => item.identifier === oldVal);
    const newItem = newVal && this.drilldownItemElements.find((item) => item.identifier === newVal);

    // Secondary Drawer is closed => only update state
    if (!newItem) {
      if (this.isDesktop) {
        this.syncActiveItem();
      } else {
        const animation = this.animateDrawerFade('::after', 'out');
        await animation.finished;
        this.syncActiveItem();
        this.animateDrawerFade('::after', 'in');
      }
    }

    // Secondary Drawer is opened => update state + fade in
    if (!oldItem) {
      if (this.isDesktop) {
        this.syncActiveItem();
        this.animateDrawerFade('::after', 'in');
      } else {
        const animation = this.animateDrawerFade('::after', 'out');
        await animation.finished;
        this.syncActiveItem();
        this.animateDrawerFade('::after', 'in');
      }
    }

    // Active item is changed => fade out + update state + fade in
    if (newItem && oldItem) {
      const isHierarchyChanged = oldItem.parentElement !== newItem.parentElement;
      const animations = [
        this.animateDrawerFade('::after', 'out'),
        isHierarchyChanged && this.animateDrawerFade('::before', 'out'),
      ].filter(Boolean);

      await Promise.all(animations.map((a) => a.finished));
      this.syncActiveItem();
      isHierarchyChanged && this.animateDrawerFade('::before', 'in');
      this.animateDrawerFade('::after', 'in');
    }
  }

  private emitCloseSecondaryUpdate(): void {
    this.update.emit({ activeIdentifier: undefined });
  }

  private animateDrawerFade(pseudoElement: '::before' | '::after', direction: 'in' | 'out'): Animation {
    const keyframes = direction === 'in' ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }];
    const duration = direction === 'in' ? 400 : 150;
    return this.drawer?.animate(keyframes, { duration, pseudoElement });
  }

  private handleMediaQueryS = (e: MediaQueryList | MediaQueryListEvent): void => {
    this.isDesktop = !!e.matches;
  };
}
