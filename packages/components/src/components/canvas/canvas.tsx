import { breakpointM } from '@porsche-design-system/emotion';
import { Component, Element, Event, type EventEmitter, h, type JSX, Listen, Prop, State } from '@stencil/core';
import type { PropTypes } from '../../types';
import { AllowedTypes, attachComponentCss, getPrefixedTagNames, hasNamedSlot, validateProps } from '../../utils';
import { getComponentCss, rootAnimatedClass } from './canvas-styles';
import {
  CANVAS_BACKGROUNDS,
  type CanvasBackground,
  type CanvasFocusCandidate,
  type CanvasFocusChange,
  type CanvasLayout,
  type CanvasSidebar,
  type CanvasSidebarStartUpdateEventDetail,
  focusFirstPossible,
  getActiveElement,
  getFocus,
  getFocusChange,
  getPushingSidebar,
  isWithinOpenOverlay,
} from './canvas-utils';

const propTypes: PropTypes<typeof Canvas> = {
  sidebarStartOpen: AllowedTypes.boolean,
  sidebarEndOpen: AllowedTypes.boolean,
  background: AllowedTypes.oneOf<CanvasBackground>(CANVAS_BACKGROUNDS),
};

/**
 * @slot {"name": "title", "description": "Renders the application name in the header section of the sidebar start area." }
 * @slot {"name": "header-start", "description": "Renders a **sticky** header section above the content area on the **start** side (**left** in **LTR** mode / **right** in **RTL** mode)." }
 * @slot {"name": "header-end", "description": "Renders a **sticky** header section above the content area on the **end** side (**right** in **LTR** mode / **left** in **RTL** mode)." }
 * @slot {"name": "", "description": "Default slot for the main content." }
 * @slot {"name": "footer", "description": "Renders a **sticky** footer section underneath the main content." }
 * @slot {"name": "sidebar-start", "description": "Renders a sidebar area on the **start** side (**left** in **LTR** mode / **right** in **RTL** mode). Below a viewport width of 1000px it pushes the page aside, which is dimmed and can't be operated until the sidebar is closed." }
 * @slot {"name": "sidebar-end", "description": "Renders a sidebar area on the **end** side (**right** in **LTR** mode / **left** in **RTL** mode). Below a viewport width of 1000px it pushes the page aside, which is dimmed and can't be operated until the sidebar is closed." }
 * @slot {"name": "sidebar-end-header", "description": "Renders in the header section of the sidebar end area." }
 * @slot {"name": "background", "description": "Can be used to pass a sticky media element <img/> or <video/> placed underneath the main content." }
 *
 * @experimental
 */
@Component({
  tag: 'p-canvas',
  encapsulation: { type: 'shadow', clonable: true },
})
export class Canvas {
  @Element() public host!: HTMLElement;

  /** Controls whether the navigation sidebar on the start side (left in LTR) is open or collapsed. */
  @Prop() public sidebarStartOpen?: boolean = false;

  /** Controls whether the utility sidebar on the end side (right in LTR) is open or collapsed. */
  @Prop() public sidebarEndOpen?: boolean = false;

  /** Sets the background color of the main content area and automatically applies a matching color to the sidebar. */
  @Prop() public background?: CanvasBackground = 'canvas';

  /** Emitted when the user toggles the start sidebar, with the new open state in the event detail. Below a viewport width of 1000px it is also emitted when the user closes the open sidebar by a click on the dimmed page or the Escape key. */
  @Event({ bubbles: false }) public sidebarStartUpdate?: EventEmitter<CanvasSidebarStartUpdateEventDetail>;

  /** Emitted when the user dismisses the end sidebar via the close button. Below a viewport width of 1000px it is also emitted on a click on the dimmed page or the Escape key. */
  @Event({ bubbles: false }) public sidebarEndDismiss?: EventEmitter<void>;

  @State() private isNarrowLayout = false;

  private hasTitle: boolean;
  private hasSidebarEnd: boolean;
  private hasFooter: boolean;
  private hasBackground: boolean;
  private root: HTMLDivElement;
  private header: HTMLElement;
  private sidebarStart: HTMLElement;
  private sidebarStartToggle: HTMLElement;
  private sidebarStartButton: HTMLElement;
  private sidebarEnd: HTMLElement;
  private sidebarEndButton: HTMLElement;
  private matchMediaQueryM = window.matchMedia(`(min-width: ${breakpointM}px)`);
  // The sidebar that pushed the page aside in the last render.
  private pushingSidebar: CanvasSidebar | undefined;
  private hasKeydownListener = false;
  // The layout of the last render, which the next update is compared with.
  private renderedLayout: CanvasLayout;
  // Where the focus goes with the update that is under way.
  private focusChange: CanvasFocusChange;
  private activeElementBeforeUpdate: HTMLElement | null;
  // What had the focus before it moved into a sidebar that pushed the page aside or into the end sidebar, to give it
  // back once the sidebar is closed.
  private elementToRestoreFocus: HTMLElement | null;
  // The control of the header that was activated while it had the focus, until the focus leaves it or the canvas
  // updates. A sidebar that opens meanwhile was opened by it.
  private activatedHeaderControl: HTMLElement | null = null;
  // Whether the user has clicked in the canvas or closed a sidebar by Escape since a sidebar last opened or closed.
  // The sidebar that opens or closes next is animated then. One that the application moves on its own is not.
  private hasUserInteracted = false;

  @Listen('click', { capture: true })
  public onClick(e: MouseEvent): void {
    this.hasUserInteracted = true;
    const path = e.composedPath();
    const activeElement = getActiveElement();
    const controlIndex = path.indexOf(activeElement);
    this.activatedHeaderControl = controlIndex > -1 && controlIndex < path.indexOf(this.header) ? activeElement : null;
  }

  @Listen('focusout')
  public onFocusout(): void {
    this.activatedHeaderControl = null;
  }

  public connectedCallback(): void {
    this.isNarrowLayout = !this.matchMediaQueryM.matches;
    // matchmedia-polyfill only implements addListener in jsdom-polyfill
    this.matchMediaQueryM.addEventListener?.('change', this.onMediaQueryMChange);
    this.syncKeydownListener(!!this.pushingSidebar);
  }

  public componentDidLoad(): void {
    this.updateRenderedLayout();
  }

  public componentWillUpdate(): void {
    const layout = this.captureLayout();
    // An update that leaves the sidebars as they are, e.g. one of the background, leaves a running animation alone.
    if (
      layout.isSidebarStartOpen !== this.renderedLayout.isSidebarStartOpen ||
      layout.isSidebarEndOpen !== this.renderedLayout.isSidebarEndOpen
    ) {
      this.root?.classList.toggle(rootAnimatedClass, this.hasUserInteracted);
      this.hasUserInteracted = false;
    }

    // A sidebar that closes and a page that gets locked turn inert, which drops the focus from them. So where the focus
    // goes is decided before the update.
    const activeElement = getActiveElement();
    this.activeElementBeforeUpdate = activeElement === document.body ? null : activeElement;
    this.focusChange = getFocusChange(
      this.renderedLayout,
      layout,
      getFocus(this.activeElementBeforeUpdate, this.host, this.sidebarStart, this.sidebarEnd, this.sidebarStartToggle),
      !!this.activatedHeaderControl && this.activatedHeaderControl === activeElement
    );
  }

  public componentDidUpdate(): void {
    const { candidates, elementToRestoreFocus } = this.focusChange;
    // The toggle in the header is rendered anew whenever the start sidebar closes, so the elements are looked up after
    // the update.
    const elements: Record<CanvasFocusCandidate, HTMLElement | null | undefined> = {
      sidebarStartButton: this.sidebarStartButton,
      sidebarStart: this.sidebarStart,
      sidebarEndButton: this.sidebarEndButton,
      sidebarEnd: this.sidebarEnd,
      sidebarStartToggle: this.sidebarStartToggle,
      header: this.header,
      elementToRestoreFocus: this.elementToRestoreFocus,
    };
    const elementsToFocus = candidates.map((candidate) => elements[candidate]);

    if (elementToRestoreFocus === 'remember') {
      this.elementToRestoreFocus = this.activeElementBeforeUpdate;
    } else if (elementToRestoreFocus === 'forget') {
      this.elementToRestoreFocus = null;
    }
    if (elementsToFocus.length) {
      focusFirstPossible(elementsToFocus);
    }

    this.updateRenderedLayout();
    this.activatedHeaderControl = null;
  }

  public disconnectedCallback(): void {
    // matchmedia-polyfill only implements removeListener in jsdom-polyfill
    this.matchMediaQueryM.removeEventListener?.('change', this.onMediaQueryMChange);
    this.syncKeydownListener(false);
  }

  public render(): JSX.Element {
    validateProps(this, propTypes);

    this.hasTitle = hasNamedSlot(this.host, 'title');
    this.hasSidebarEnd = hasNamedSlot(this.host, 'sidebar-end');
    this.hasFooter = hasNamedSlot(this.host, 'footer');
    this.hasBackground = hasNamedSlot(this.host, 'background');

    attachComponentCss(this.host, getComponentCss, this.sidebarStartOpen, this.sidebarEndOpen, this.background);

    const PrefixedTagNames = getPrefixedTagNames(this.host);
    const pushingSidebar = getPushingSidebar(this.isNarrowLayout, this.sidebarStartOpen, this.sidebarEndOpen);
    const isPageInert = !!pushingSidebar;

    return (
      <div class="root" ref={(el: HTMLDivElement) => (this.root = el)}>
        <header class="header" tabIndex={-1} inert={isPageInert} ref={(el: HTMLElement) => (this.header = el)}>
          <div class="blur">
            <div />
            <div />
            <div />
            <div />
            <div />
            <div />
            <div />
            <div />
          </div>
          <div class="header__area header__area--start">
            {!this.sidebarStartOpen && (
              <PrefixedTagNames.pButton
                icon="sidebar"
                variant="secondary"
                compact={true}
                hide-label="true"
                aria={{ 'aria-expanded': this.sidebarStartOpen }}
                onClick={this.toggleSidebarStart}
                ref={(el: HTMLElement) => (this.sidebarStartToggle = el)}
              >
                {this.sidebarStartOpen ? 'Close' : 'Open'} navigation sidebar
              </PrefixedTagNames.pButton>
            )}
            <slot name="header-start" />
          </div>
          <PrefixedTagNames.pCrest class="header__crest" />
          <PrefixedTagNames.pWordmark class="header__wordmark" size="inherit" />
          <div class="header__area header__area--end">
            <slot name="header-end" />
          </div>
        </header>
        <aside
          class="sidebar sidebar--start"
          inert={!this.sidebarStartOpen || pushingSidebar === 'end'}
          aria-label={`Navigation sidebar ${this.sidebarStartOpen ? 'open' : 'closed'}`}
          tabIndex={-1}
          ref={(el: HTMLElement) => (this.sidebarStart = el)}
        >
          <div class="sidebar__header sidebar__header--start">
            <PrefixedTagNames.pButton
              icon="sidebar"
              variant="secondary"
              compact={true}
              hide-label="true"
              aria={{ 'aria-expanded': this.sidebarStartOpen }}
              onClick={this.toggleSidebarStart}
              ref={(el: HTMLElement) => (this.sidebarStartButton = el)}
            >
              {this.sidebarStartOpen ? 'Close' : 'Open'} navigation sidebar
            </PrefixedTagNames.pButton>
            {this.hasTitle && (
              <h2>
                <slot name="title" />
              </h2>
            )}
          </div>
          <slot name="sidebar-start" />
        </aside>
        <main class="main" inert={isPageInert}>
          <slot />
        </main>
        {this.hasSidebarEnd && (
          <aside
            class="sidebar sidebar--end"
            inert={!this.sidebarEndOpen}
            aria-label={`Settings sidebar ${this.sidebarEndOpen ? 'open' : 'closed'}`}
            tabIndex={-1}
            ref={(el: HTMLElement) => (this.sidebarEnd = el)}
          >
            <div class="sidebar__header sidebar__header--end">
              <slot name="sidebar-end-header" />
              <PrefixedTagNames.pButton
                icon="close"
                variant="secondary"
                compact={true}
                hide-label="true"
                aria={{ 'aria-expanded': this.sidebarEndOpen }}
                onClick={this.onDismissSidebarEnd}
                ref={(el: HTMLElement) => (this.sidebarEndButton = el)}
              >
                {this.sidebarEndOpen ? 'Close' : 'Open'} settings sidebar
              </PrefixedTagNames.pButton>
            </div>
            <slot name="sidebar-end" />
          </aside>
        )}
        {this.hasFooter && (
          <footer class="footer" inert={isPageInert}>
            <slot name="footer" />
          </footer>
        )}
        {this.hasBackground && <slot name="background" />}
        {/** biome-ignore lint/a11y/noStaticElementInteractions: pointer shortcut like the backdrop of a dialog, the keyboard has Escape and the button in the sidebar */}
        <div class="scrim" onClick={this.closePushingSidebar} />
      </div>
    );
  }

  private toggleSidebarStart = (): void => {
    this.sidebarStartUpdate.emit({
      open: !this.sidebarStartOpen,
    });
  };

  private onDismissSidebarEnd = (): void => {
    this.sidebarEndDismiss.emit();
  };

  private captureLayout = (): CanvasLayout => {
    return {
      isNarrowLayout: this.isNarrowLayout,
      isSidebarStartOpen: this.sidebarStartOpen,
      isSidebarEndOpen: this.sidebarEndOpen,
    };
  };

  private updateRenderedLayout = (): void => {
    this.renderedLayout = this.captureLayout();
    this.pushingSidebar = getPushingSidebar(this.isNarrowLayout, this.sidebarStartOpen, this.sidebarEndOpen);
    this.syncKeydownListener(!!this.pushingSidebar);
  };

  private closePushingSidebar = (): void => {
    const pushingSidebar = getPushingSidebar(this.isNarrowLayout, this.sidebarStartOpen, this.sidebarEndOpen);
    if (pushingSidebar === 'end') {
      this.sidebarEndDismiss.emit();
    } else if (pushingSidebar === 'start') {
      this.sidebarStartUpdate.emit({ open: false });
    }
  };

  // Listens on the document like `p-banner` and `p-popover`, so Escape also works while nothing is focused, which
  // Safari gets to with a single Tab.
  private syncKeydownListener = (isActive: boolean): void => {
    if (isActive !== this.hasKeydownListener) {
      this.hasKeydownListener = isActive;
      document[isActive ? 'addEventListener' : 'removeEventListener']('keydown', this.onKeydown);
    }
  };

  private onKeydown = (e: KeyboardEvent): void => {
    const sidebar = this.pushingSidebar === 'start' ? this.sidebarStart : this.sidebarEnd;
    // `defaultPrevented` leaves Escape to what handled it in the sidebar, e.g. an open `p-select`. An Escape from
    // anywhere else than the sidebar belongs to what is focused there, e.g. a `p-modal` opened from the sidebar, and
    // one from an open overlay in the sidebar to that overlay, e.g. a `p-popover`.
    if (
      e.key === 'Escape' &&
      !e.defaultPrevented &&
      (e.target === document.body || (e.composedPath().includes(sidebar) && !isWithinOpenOverlay(e, sidebar)))
    ) {
      this.hasUserInteracted = true;
      this.closePushingSidebar();
    }
  };

  // Below the breakpoint the sidebars move by `transform`, from it on by `grid-template-columns`. The switch between
  // the two layouts would be animated like a toggle and show a closed sidebar for the duration of the transition. A
  // sidebar that the application opens or closes with the layout is not animated either.
  private onMediaQueryMChange = (): void => {
    this.hasUserInteracted = false;
    this.root?.classList.remove(rootAnimatedClass);
    this.isNarrowLayout = !this.matchMediaQueryM.matches;
  };
}
