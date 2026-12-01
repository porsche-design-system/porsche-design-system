import { Component, type ComponentShouldUpdateChanges, Element, h, type JSX, Prop, State, Watch } from '@stencil/core';
import type { PropTypes, SelectedAriaAttributes } from '../../types';
import {
  AllowedTypes,
  attachComponentCss,
  hasAnyPropValueChanged,
  parseAndGetAriaAttributes,
  parseJSONAttribute,
  validateProps,
} from '../../utils';
import { getComponentCss } from './scroller-styles';
import {
  isScrollable,
  SCROLLER_ALIGN_SCROLL_INDICATORS,
  SCROLLER_ARIA_ATTRIBUTES,
  type ScrollerAlignScrollIndicator,
  type ScrollerAriaAttribute,
  type ScrollerDirection,
  type ScrollerScrollToPosition,
} from './scroller-utils';

const propTypes: PropTypes<typeof Scroller> = {
  sticky: AllowedTypes.boolean,
  compact: AllowedTypes.boolean,
  scrollbar: AllowedTypes.boolean,
  aria: AllowedTypes.aria<ScrollerAriaAttribute>(SCROLLER_ARIA_ATTRIBUTES),
  scrollToPosition: AllowedTypes.shape<ScrollerScrollToPosition>({
    scrollPosition: AllowedTypes.number,
    isSmooth: AllowedTypes.boolean,
  }),
  alignScrollIndicator: AllowedTypes.oneOf<ScrollerAlignScrollIndicator>(SCROLLER_ALIGN_SCROLL_INDICATORS),
};

/**
 * @slot {"name": "", "description": "Default slot for the scroller content." }
 */
@Component({
  tag: 'p-scroller',
  encapsulation: { type: 'shadow', clonable: true },
})
export class Scroller {
  @Element() public host!: HTMLElement;

  /** Shows the browser's native scrollbar inside the scroller, in addition to the scroll indicator arrows. */
  @Prop() public scrollbar?: boolean = false;

  /** Reduces the scroller's padding and the gap between slotted items for use in dense layouts. */
  @Prop() public compact?: boolean;

  /** Sets ARIA role and attributes on the scroller's scroll container, useful for tablist navigation patterns and additional accessibility context. */
  @Prop() public aria?: SelectedAriaAttributes<ScrollerAriaAttribute>;

  /**
   * @experimental Makes the indicator sticky at the top or bottom while scrolling depending on the scroll direction.
   */
  @Prop() public sticky?: boolean = false;

  /** @deprecated since v4.0.0, will be removed with next major release, has no effect anymore. */
  @Prop() public alignScrollIndicator?: ScrollerAlignScrollIndicator = 'center';

  /** @deprecated since v4.0.0, use native `scrollIntoView()` on the slotted element itself. */
  @Prop({ mutable: true }) public scrollToPosition?: ScrollerScrollToPosition;

  @State() private isIndicatorPrevVisible: boolean = false;
  @State() private isIndicatorNextVisible: boolean = false;

  private intersectionObserver: IntersectionObserver;
  private resizeObserver: ResizeObserver;
  private scrollArea: HTMLElement;
  private sentinelLeft: HTMLElement;
  private sentinelRight: HTMLElement;

  @Watch('scrollToPosition')
  public scrollToPositionHandler(): void {
    // TODO: does this.scrollToPosition already have the new value? or why aren't we using the first parameter of this function
    this.scrollToPosition = parseJSONAttribute(this.scrollToPosition);

    // watcher might trigger before ref is defined with ssr
    if (this.scrollArea) {
      const { scrollPosition, isSmooth } = this.scrollToPosition;
      this.scrollArea.scrollTo({ left: scrollPosition, behavior: isSmooth ? 'smooth' : 'instant' });
    }
  }

  public connectedCallback(): void {
    if (this.scrollArea) {
      this.scrollToPosition = parseJSONAttribute(this.scrollToPosition);
    }
  }

  public componentDidLoad(): void {
    this.initIntersectionObserver();
    this.initResizeObserver();
    if (this.scrollToPosition) {
      this.scrollToPositionHandler();
    }
  }

  public componentShouldUpdate(changes: ComponentShouldUpdateChanges): boolean {
    // scrollToPosition should only update if scrollable
    return hasAnyPropValueChanged(
      changes,
      isScrollable(this.isIndicatorPrevVisible, this.isIndicatorNextVisible) ? [] : ['scrollToPosition']
    );
  }

  public render(): JSX.Element {
    validateProps(this, propTypes);
    attachComponentCss(
      this.host,
      getComponentCss,
      this.isIndicatorPrevVisible,
      this.isIndicatorNextVisible,
      this.sticky,
      this.scrollbar,
      this.compact
    );

    return (
      <div class="root">
        {/** biome-ignore lint/a11y/noStaticElementInteractions: mainly a visual scroll indicator, a11y compliance is given by native scroll container */}
        <span class="prev" onClick={() => this.scroll('prev')} />
        {/** biome-ignore lint/a11y/noStaticElementInteractions: mainly a visual scroll indicator, a11y compliance is given by native scroll container */}
        <span class="next" onClick={() => this.scroll('next')} />
        <div
          class="scroll"
          ref={(el) => (this.scrollArea = el)}
          {...parseAndGetAriaAttributes(this.aria)}
          tabIndex={this.isIndicatorPrevVisible || this.isIndicatorNextVisible ? 0 : null}
        >
          <span class="sentinel" ref={(el) => (this.sentinelLeft = el)} />
          <slot />
          <span class="sentinel" ref={(el) => (this.sentinelRight = el)} />
        </div>
      </div>
    );
  }

  private initIntersectionObserver = (): void => {
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting, boundingClientRect } of entries) {
          // A sentinel without a layout box, e.g. within a `display: none` ancestor, is reported as not intersecting.
          // That says nothing about the scroll position, so the indicators keep their state until the box is back.
          if (boundingClientRect.width === 0) {
            continue;
          }
          if (target === this.sentinelLeft) {
            this.isIndicatorPrevVisible = !isIntersecting;
          } else if (target === this.sentinelRight) {
            this.isIndicatorNextVisible = !isIntersecting;
          }
        }
      },
      {
        root: this.scrollArea,
        // Defines the percentage of how much of the target (sentinel) is visible within the element specified (this.host).
        // In this case 0.9px of the trigger have to be hidden to show the gradient
        threshold: 0.1,
      }
    );

    this.intersectionObserver.observe(this.sentinelLeft);
    this.intersectionObserver.observe(this.sentinelRight);
  };

  private initResizeObserver = (): void => {
    // Scrolling is covered by the IntersectionObserver alone. The ResizeObserver covers a scroll area that gets its
    // layout box back, e.g. when a `display: none` ancestor is shown: a sentinel that lies outside the scroll area
    // then is "not intersecting", as it was without a layout box, so the IntersectionObserver reports nothing.
    // Observing both sentinels anew makes it report their current intersection.
    this.resizeObserver = new ResizeObserver(() => {
      for (const sentinel of [this.sentinelLeft, this.sentinelRight]) {
        this.intersectionObserver.unobserve(sentinel);
        this.intersectionObserver.observe(sentinel);
      }
    });
    this.resizeObserver.observe(this.scrollArea);
  };

  private scroll = (direction: ScrollerDirection): void => {
    const left = this.scrollArea.offsetWidth * 0.5;
    this.scrollArea?.scrollBy({
      left: direction === 'prev' ? -left : left,
      behavior: 'smooth',
    });
  };
}
