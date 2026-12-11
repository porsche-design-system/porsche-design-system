import { gridGap, motionEasingBase } from '@porsche-design-system/emotion';
import { Splide } from '@splidejs/splide';
import {
  Component,
  type ComponentShouldUpdateChanges,
  Element,
  Event,
  type EventEmitter,
  forceUpdate,
  Host,
  h,
  type JSX,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import type { BreakpointCustomizable, PropTypes, SelectedAriaAttributes, ValidatorFunction } from '../../types';
import {
  AllowedTypes,
  attachComponentCss,
  getCurrentMatchingBreakpointValue,
  getPrefixedTagNames,
  hasAnyPropValueChanged,
  hasDescription,
  hasHeading,
  hasNamedSlot,
  hasPropValueChanged,
  observeBreakpointChange,
  observeChildren,
  parseAndGetAriaAttributes,
  parseJSON,
  parseJSONAttribute,
  parseJSONBoolean,
  unobserveBreakpointChange,
  unobserveChildren,
  validateProps,
} from '../../utils';
import type { BreakpointValues } from '../../utils/breakpoint-customizable';
import {
  carouselTransitionDuration,
  controlDisabledClass,
  cssVariableControlsColorScheme,
  getComponentCss,
} from './carousel-styles';
import {
  CAROUSEL_ALIGN_CONTROLS,
  CAROUSEL_ALIGN_HEADERS,
  CAROUSEL_ALIGN_SLIDES,
  CAROUSEL_ARIA_ATTRIBUTES,
  CAROUSEL_CONTROLS_BACKGROUNDS,
  CAROUSEL_CONTROLS_LAYOUTS,
  CAROUSEL_HEADING_SIZES,
  CAROUSEL_SLIDES_PER_PAGE,
  CAROUSEL_WIDTHS,
  type CarouselAlignControls,
  type CarouselAlignHeader,
  type CarouselAlignSlides,
  type CarouselAriaAttribute,
  type CarouselControlsBackground,
  type CarouselControlsLayout,
  type CarouselHeadingSize,
  type CarouselInternationalization,
  type CarouselSlidesPerPage,
  type CarouselUpdateEventDetail,
  type CarouselWidth,
  DEFAULT_NEXT_LABEL,
  DEFAULT_PREV_LABEL,
  DEFAULT_SLIDE_LABEL,
  getAmountOfPages,
  getBulletLabel,
  getColorSchemeBelowControls,
  getLangDirection,
  getSlideStatusMessage,
  getSlidesAndAddAttributes,
  getSplideBreakpoints,
  isInfinitePagination,
  renderBullets,
  renderPagination,
  slideNext,
  slidePrev,
  updateBullets,
  updatePagination,
  updatePrevNextButtons,
} from './carousel-utils';

const propTypes: PropTypes<typeof Carousel> = {
  heading: AllowedTypes.string,
  headingSize: AllowedTypes.oneOf<CarouselHeadingSize>(CAROUSEL_HEADING_SIZES),
  description: AllowedTypes.string,
  alignHeader: AllowedTypes.oneOf<CarouselAlignHeader>(CAROUSEL_ALIGN_HEADERS),
  rewind: AllowedTypes.boolean,
  width: AllowedTypes.oneOf<CarouselWidth>(CAROUSEL_WIDTHS),
  slidesPerPage: AllowedTypes.oneOf<ValidatorFunction>([
    AllowedTypes.breakpoint<CarouselSlidesPerPage>(CAROUSEL_SLIDES_PER_PAGE),
  ]),
  gradient: AllowedTypes.boolean,
  focusOnCenterSlide: AllowedTypes.boolean,
  trimSpace: AllowedTypes.boolean,
  pagination: AllowedTypes.breakpoint('boolean'),
  aria: AllowedTypes.aria<CarouselAriaAttribute>(CAROUSEL_ARIA_ATTRIBUTES),
  intl: AllowedTypes.shape<Required<CarouselInternationalization>>({
    prev: AllowedTypes.string,
    next: AllowedTypes.string,
    first: AllowedTypes.string,
    last: AllowedTypes.string,
    slideLabel: AllowedTypes.string,
    slide: AllowedTypes.string,
    slideX: AllowedTypes.string,
    pageX: AllowedTypes.string,
  }),
  activeSlideIndex: AllowedTypes.number,
  skipLinkTarget: AllowedTypes.string,
  alignControls: AllowedTypes.oneOf<CarouselAlignControls>(CAROUSEL_ALIGN_CONTROLS),
  controlsLayout: AllowedTypes.oneOf<CarouselControlsLayout>(CAROUSEL_CONTROLS_LAYOUTS),
  controlsBackground: AllowedTypes.oneOf<CarouselControlsBackground>(CAROUSEL_CONTROLS_BACKGROUNDS),
  compact: AllowedTypes.boolean,
  sticky: AllowedTypes.boolean,
  alignSlides: AllowedTypes.oneOf<CarouselAlignSlides>(CAROUSEL_ALIGN_SLIDES),
};

/**
 * @slot {"name": "heading", "description": "Renders a heading above the carousel.", "isDeprecated": true }
 * @slot {"name": "description", "description": "Renders descriptive content below the heading.", "isDeprecated": true }
 * @slot {"name": "controls", "description": "Renders custom controls such as navigation buttons or indicators.", "isDeprecated": true }
 * @slot {"name": "", "description": "Default slot for the carousel slides." }
 *
 * @controlled { "props": ["activeSlideIndex"], "event": "update", "isInternallyMutated": true }
 */
@Component({
  tag: 'p-carousel',
  encapsulation: { type: 'shadow', clonable: true },
})
export class Carousel {
  @Element() public host!: HTMLElement;

  /**
   * @deprecated Will be removed in the next major release. Render the heading above the carousel instead and label the carousel with the `aria` prop.
   * Sets the heading text displayed above the carousel. Also used as the accessible label when no `aria` prop is set. */
  @Prop() public heading?: string;

  /**
   * @deprecated Will be removed in the next major release, along with the `heading` prop and the `heading` slot.
   * Sets the font size of the carousel heading. */
  @Prop() public headingSize?: CarouselHeadingSize = 'x-large';

  /**
   * @deprecated Will be removed in the next major release. Render the description above the carousel instead.
   * Sets the description text displayed below the heading for additional context. */
  @Prop() public description?: string;

  /**
   * @deprecated Will be removed in the next major release, along with the `heading` and the `description`. Use `alignSlides` to center slides that do not fill the carousel.
   * Controls the horizontal alignment of the heading and description. `center` also centers slides that do not fill the carousel. */
  @Prop() public alignHeader?: CarouselAlignHeader = 'start';

  /**
   * @deprecated Will be removed in the next major release, along with the `controls` slot. Render custom controls outside of the carousel instead.
   * Controls the alignment of custom slotted controls within the header area. */
  @Prop() public alignControls?: CarouselAlignControls = 'auto';

  /** Enables infinite looping — navigating past the last slide wraps back to the first, and vice versa. */
  @Prop() public rewind?: boolean = false;

  /** Sets the maximum width and outer spacing of the carousel, aligned to PDS grid widths. */
  @Prop() public width?: CarouselWidth = 'basic';

  /** Sets how many slides are visible at once. Use `auto` to control each slide's width via CSS. Supports responsive breakpoint values. */
  @Prop() public slidesPerPage?: BreakpointCustomizable<CarouselSlidesPerPage> = 1;

  /** Aligns the slides when they do not fill the carousel, i.e. with fewer slides than `slidesPerPage` or with narrow slides and `slidesPerPage="auto"`: `start` places them at the start of the carousel, `center` centers them. Has no effect once the slides overflow. */
  @Prop() public alignSlides?: CarouselAlignSlides = 'start';

  /** Shows pagination dot indicators below the carousel, or within the controls bar unless `controlsLayout` is `header`. Supports responsive breakpoint values. */
  @Prop() public pagination?: BreakpointCustomizable<boolean> = false;

  /** Sets the arrangement of the previous and next buttons and the pagination. With `bar` they are rendered as a bar centered below the slides. With `rail` that bar is grouped on a common background. With `edges`, which is experimental, the buttons are placed at the start and the end edge of the slides, vertically centered above them, while the pagination stays below the slides; the buttons are hidden on viewports smaller than breakpoint `s`. With `header` the buttons are rendered above the slides, which is deprecated and will be removed in the next major release. */
  @Prop() public controlsLayout?: CarouselControlsLayout = 'header';

  /** Sets the background of the controls. `frosted` is meant for controls on top of images, videos, or gradients: with `sticky` a `frosted` bar takes over the `color-scheme` of the slides it floats above, as long as all of them have the same one. Has no effect when `controlsLayout` is `header`. */
  @Prop() public controlsBackground?: CarouselControlsBackground = 'frosted';

  /** Reduces the height and padding of the controls. Has no effect when `controlsLayout` is `header`. */
  @Prop() public compact?: boolean = false;

  /** Makes the controls bar stick to the bottom of the viewport until the end of the carousel is visible, so that it floats above slides that are higher than the viewport. With `controlsLayout="edges"` the previous and next buttons stay within the viewport as well. Has no effect when `controlsLayout` is `header`. */
  @Prop() public sticky?: boolean = false;

  /** Sets ARIA attributes on the carousel region element for improved accessibility. */
  @Prop() public aria?: SelectedAriaAttributes<CarouselAriaAttribute>;

  /** Overrides the default label strings used for the previous, next, and page indicators — useful for localization. `slideX` and `pageX` label the pagination of the controls bar, e.g. `Go to page %s`. */
  @Prop() public intl?: CarouselInternationalization;

  // TODO: this prop seeds the initial slide and is the controlled value at the same time. React splits
  //  those into defaultValue and value, so a consumer cannot reliably drive it. To be split into
  //  defaultActiveSlideIndex + activeSlideIndex in v5, see
  //  https://github.com/porsche-design-system/porsche-design-system/issues/4689
  /** Sets the zero-based index of the currently visible slide. Update this to navigate programmatically. */
  @Prop() public activeSlideIndex?: number = 0;

  /** Sets the `href` of an in-page skip link that lets keyboard users jump past the carousel slides. It is shown while it has the focus: above the start of the slides, and with `controlsLayout="header"` next to the previous and next buttons above the slides. */
  @Prop() public skipLinkTarget?: string;

  /** When enabled, each slide is individually focusable and the carousel navigates one slide at a time instead of one page. */
  @Prop() public focusOnCenterSlide?: boolean = false;

  /** Shows a gradient fade at the start and end edges to visually indicate more slides beyond the viewport. */
  @Prop() public gradient?: boolean = false;

  /** Removes whitespace before the first and after the last slide when `focusOnCenterSlide` is enabled. */
  @Prop() public trimSpace?: boolean = false;

  /** Emitted when the carousel navigates to a new slide, with the active and previous slide indexes in the event detail. */
  @Event({ bubbles: false }) public update: EventEmitter<CarouselUpdateEventDetail>;

  @State() private amountOfPages: number;

  private splide: Splide;
  private container: HTMLElement;
  private btnPrev: HTMLPButtonPureElement | HTMLPButtonElement;
  private btnNext: HTMLPButtonPureElement | HTMLPButtonElement;
  private paginationEl: HTMLElement;
  private controlsEl: HTMLElement;
  private sentinelEl: HTMLElement;
  private observedSentinelEl: HTMLElement;
  private controlsObserver: IntersectionObserver;
  private isControlsFloating = false;
  private slideStatusEl: HTMLElement;
  private slides: HTMLElement[] = [];
  /** Skips the next live-region update when navigation was caused by focusing a slide. */
  private suppressNextStatusAnnounce = false;

  private get parsedSlidesPerPage(): BreakpointValues<CarouselSlidesPerPage> | number | 'auto' {
    return parseJSON(this.slidesPerPage) as BreakpointValues<CarouselSlidesPerPage> | number | 'auto';
  }

  private get parsedPagination(): BreakpointValues<boolean> | boolean {
    return parseJSONBoolean(this.pagination);
  }

  private get splideSlides(): HTMLElement[] {
    return this.splide.Components.Elements.slides;
  }

  private get hasNavigation(): boolean {
    return this.parsedSlidesPerPage === 'auto' || this.amountOfPages > 1;
  }

  @Watch('activeSlideIndex')
  public activeSlideHandler(newValue: number): void {
    // splide is created in componentDidLoad, which applies the current activeSlideIndex itself
    this.splide?.go(newValue); // change event is emitted via splide.on('move')
  }

  @Watch('slidesPerPage')
  @Watch('rewind')
  @Watch('trimSpace')
  @Watch('focusOnCenterSlide')
  @Watch('intl')
  public splideOptionsHandler(newValue: unknown, oldValue: unknown): void {
    // a framework hands over a new object with the same content on every render, which changes nothing
    if (hasPropValueChanged(newValue, oldValue)) {
      if (this.splide) {
        // splideJS reads its breakpoints only when constructed, and the other options are passed to it there as well,
        // so a new instance is needed to apply the new value
        const { index } = this.splide;
        const lastIndex = (this.focusOnCenterSlide ? this.slides.length : this.calcAmountOfPages()) - 1;
        this.splide.destroy();
        // a slide that is no position of its own any more, e.g. with more slides per page, makes way for the last page
        this.initSplide(Math.max(Math.min(index, lastIndex), 0));
      }
      this.updateAmountOfPages();
    }
  }

  public connectedCallback(): void {
    observeChildren(
      this.host,
      () => {
        const prevAmountOfPages = this.amountOfPages;
        this.updateSlidesAndPagination();
        // a changed amountOfPages already re-renders through its own state change but when it stays the
        // same nothing does, and the slots keep the old count which leaves added slides unprojected
        if (this.amountOfPages === prevAmountOfPages) {
          forceUpdate(this.host);
        }
      },
      undefined,
      { subtree: false, childList: true, attributes: false }
    );
    this.observeBreakpointChange();

    if (this.splide) {
      this.observeSlides(); // on reconnect, adjust aria attributes on slides
      // on reconnect we can reuse the splide instance
      this.updateSlidesAndPagination();
      this.registerSplideHandlers(this.splide);
      this.observeControls(); // after splide is mounted again, as in componentDidLoad
    }
  }

  public componentWillLoad(): void {
    this.updateSlidesAndPagination();
    this.observeBreakpointChange();
  }

  public componentShouldUpdate(changes: ComponentShouldUpdateChanges): boolean {
    // we need to prevent splide reinitialization via splide.refresh() when activeSlideIndex is changed from outside
    return hasAnyPropValueChanged(changes, ['activeSlideIndex']);
  }

  public componentDidLoad(): void {
    this.observeSlides(); // initial, adjust aria attributes on slides
    this.initSplide(this.activeSlideIndex);
    this.observeControls();
  }

  public componentDidUpdate(): void {
    this.splide.options = { drag: this.hasNavigation };
    this.splide.refresh(); // needs to happen after render to detect new and removed slides
    if (this.hasNavigation) {
      this.syncPagination(this.splide?.index || 0); // update pagination in case the carousel was not draggable before
      this.syncPrevNextButtons(); // go to last/first slide aria might be wrong
    }
    this.observeControls();
  }

  public disconnectedCallback(): void {
    unobserveChildren(this.host);
    unobserveChildren(this.container); // adjust aria attributes on slides
    unobserveBreakpointChange(this.host);
    this.controlsObserver?.disconnect();
    this.observedSentinelEl = undefined; // to observe anew on reconnect
    this.splide.destroy();
  }

  public render(): JSX.Element {
    validateProps(this, propTypes);
    const hasHeadingPropOrSlot = hasHeading(this.host, this.heading);
    const hasDescriptionPropOrSlot = hasDescription(this.host, this.description);
    const hasControlsSlot = hasNamedSlot(this.host, 'controls');
    attachComponentCss(
      this.host,
      getComponentCss,
      this.gradient,
      hasHeadingPropOrSlot,
      hasDescriptionPropOrSlot,
      hasControlsSlot,
      this.headingSize,
      this.width,
      this.parsedPagination,
      isInfinitePagination(this.focusOnCenterSlide ? this.slides.length : this.amountOfPages),
      this.alignHeader,
      this.hasNavigation,
      this.alignControls,
      this.controlsBackground,
      this.compact,
      this.sticky,
      this.controlsLayout,
      this.alignSlides
    );

    const PrefixedTagNames = getPrefixedTagNames(this.host);

    const btnProps = {
      class: 'btn',
      type: 'button',
      hideLabel: true,
      // 'aria-controls': 'splide-track', // TODO: cross shadow dom? use native button tag instead of p-button-pure?
    };

    const controlProps = {
      type: 'button',
      variant: 'secondary',
      hideLabel: true,
      compact: this.compact,
    } as const;

    const headingId = 'heading';
    const parsedIntl = parseJSONAttribute(this.intl || {}) as Partial<Record<'prev' | 'next', string>>;
    const isHeaderLayout = this.controlsLayout === 'header';
    const isEdgesLayout = this.controlsLayout === 'edges';
    // with the edges layout only the pagination is left for the bar
    const hasControlsBar = !isHeaderLayout && this.hasNavigation && (!isEdgesLayout || !!this.parsedPagination);

    return (
      <Host>
        {/* with the controls bar the header is rendered for its content only, its key keeps the elements after it in place when it is added or removed */}
        {(isHeaderLayout || hasHeadingPropOrSlot || hasDescriptionPropOrSlot || hasControlsSlot) && (
          <div class="header" key="header">
            {hasHeadingPropOrSlot &&
              (this.heading ? (
                <h2 class="heading" id={headingId}>
                  {this.heading}
                </h2>
              ) : (
                <div class="heading" id={headingId}>
                  <slot name="heading" />
                </div>
              ))}
            {hasDescriptionPropOrSlot && (this.description ? <p>{this.description}</p> : <slot name="description" />)}
            {hasControlsSlot && <slot name="controls" />}
            <div class="nav">
              {isHeaderLayout && this.skipLinkTarget && (
                <PrefixedTagNames.pLinkPure
                  href={this.skipLinkTarget}
                  icon="arrow-last"
                  class="btn skip-link"
                  alignLabel="start"
                  hideLabel={true}
                >
                  {/* TODO: make it i18n configurable */}
                  Skip carousel entries
                </PrefixedTagNames.pLinkPure>
              )}
              {/* Do not render both buttons conditional in an array, this will cause Next.js SSR to throw Warning: Each child in a list should have a unique "key" prop. */}
              {isHeaderLayout && this.hasNavigation && (
                <PrefixedTagNames.pButtonPure
                  {...btnProps}
                  icon="arrow-head-left"
                  ref={(ref: HTMLPButtonPureElement) => (this.btnPrev = ref)}
                  onClick={() => slidePrev(this.splide, this.amountOfPages, this.focusOnCenterSlide)}
                />
              )}
              {isHeaderLayout && this.hasNavigation && (
                <PrefixedTagNames.pButtonPure
                  {...btnProps}
                  icon="arrow-head-right"
                  ref={(ref: HTMLPButtonPureElement) => (this.btnNext = ref)}
                  onClick={() => slideNext(this.splide, this.amountOfPages, this.focusOnCenterSlide)}
                  onKeyDown={this.onNextKeyDown}
                />
              )}
            </div>
          </div>
        )}
        <div class="body">
          {/* with the controls bar there is no header left for the skip link, it is shown above the start of the slides */}
          {!isHeaderLayout && this.skipLinkTarget && (
            <PrefixedTagNames.pLink
              href={this.skipLinkTarget}
              icon="arrow-last"
              class="skip-link"
              variant="primary"
              compact={true}
            >
              {/* TODO: make it i18n configurable */}
              Skip carousel entries
            </PrefixedTagNames.pLink>
          )}
          {/* The controls precede the slides in the tab sequence, as the buttons of the header do, and are placed below
              them by their styles. The key prevents that the pagination of the header layout is patched into them,
              since both render their bullets themselves. */}
          {hasControlsBar && (
            <div class="controls" key="controls" ref={(ref) => (this.controlsEl = ref)}>
              {!isEdgesLayout && (
                <PrefixedTagNames.pButton
                  {...controlProps}
                  class="control"
                  icon="arrow-head-left"
                  ref={(ref: HTMLPButtonElement) => (this.btnPrev = ref)}
                  onClick={() => slidePrev(this.splide, this.amountOfPages, this.focusOnCenterSlide)}
                >
                  {/* names the button until its aria-label is set, which happens after its first render */}
                  {parsedIntl.prev || DEFAULT_PREV_LABEL}
                </PrefixedTagNames.pButton>
              )}
              {this.parsedPagination && (
                // the key keeps the element and its bullets, when the buttons next to it are added or removed
                // biome-ignore lint/a11y/noStaticElementInteractions: handles the clicks of its buttons
                <div
                  class="pagination"
                  key="bullets"
                  ref={(ref) => (this.paginationEl = ref)}
                  onClick={this.onBulletClick}
                />
              )}
              {!isEdgesLayout && (
                <PrefixedTagNames.pButton
                  {...controlProps}
                  class="control"
                  icon="arrow-head-right"
                  ref={(ref: HTMLPButtonElement) => (this.btnNext = ref)}
                  onClick={() => slideNext(this.splide, this.amountOfPages, this.focusOnCenterSlide)}
                >
                  {parsedIntl.next || DEFAULT_NEXT_LABEL}
                </PrefixedTagNames.pButton>
              )}
            </div>
          )}
          {/* the area of the slides, which the buttons of the edges layout are placed above */}
          <div class="stage" key="stage">
            {/* Do not render both buttons conditional in an array, see the buttons of the header */}
            {isEdgesLayout && this.hasNavigation && (
              <PrefixedTagNames.pButton
                {...controlProps}
                class="control control--prev"
                icon="arrow-head-left"
                ref={(ref: HTMLPButtonElement) => (this.btnPrev = ref)}
                onClick={() => slidePrev(this.splide, this.amountOfPages, this.focusOnCenterSlide)}
              >
                {parsedIntl.prev || DEFAULT_PREV_LABEL}
              </PrefixedTagNames.pButton>
            )}
            {isEdgesLayout && this.hasNavigation && (
              <PrefixedTagNames.pButton
                {...controlProps}
                class="control control--next"
                icon="arrow-head-right"
                ref={(ref: HTMLPButtonElement) => (this.btnNext = ref)}
                onClick={() => slideNext(this.splide, this.amountOfPages, this.focusOnCenterSlide)}
              >
                {parsedIntl.next || DEFAULT_NEXT_LABEL}
              </PrefixedTagNames.pButton>
            )}
            {/* biome-ignore lint/a11y/noStaticElementInteractions: ok */}
            <div
              id="splide"
              key="splide"
              class="splide"
              {...parseAndGetAriaAttributes({
                'aria-labelledby': hasHeadingPropOrSlot && !this.aria ? headingId : undefined,
                ...parseAndGetAriaAttributes(this.aria),
              })}
              ref={(ref) => (this.container = ref)}
              onMouseDown={(e) => e.preventDefault()} // enables native click events on slotted interactive elements
              onFocusin={this.onSplideFocusIn}
            >
              <div class="splide__track">
                <div class="splide__list">
                  {this.slides.map((_, i) => (
                    <div key={i} class="splide__slide" tabIndex={0}>
                      <slot name={`slide-${i}`} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* marks the end of the slides for the controls bar that takes over their color scheme */}
          {hasControlsBar && this.controlsBackground === 'frosted' && this.sticky && (
            <div key="sentinel" ref={(ref) => (this.sentinelEl = ref)} />
          )}
          {isHeaderLayout && this.parsedPagination && this.hasNavigation && (
            <div class="pagination-container" key="pagination" aria-hidden="true">
              <div class="pagination" ref={(ref) => (this.paginationEl = ref)} />
            </div>
          )}
        </div>
        <div class="slide-status" aria-live="polite" aria-atomic="true" ref={(ref) => (this.slideStatusEl = ref)} />
      </Host>
    );
  }

  private initSplide(startIndex: number): void {
    this.splide = new Splide(this.container, {
      start: startIndex,
      arrows: false,
      easing: motionEasingBase,
      focus: this.focusOnCenterSlide ? 'center' : undefined,
      trimSpace: this.trimSpace,
      pagination: false,
      rewind: this.rewind,
      rewindByDrag: true, // only works when rewind: true
      drag: this.hasNavigation,
      perMove: 1,
      mediaQuery: 'min',
      speed: Number.parseFloat(carouselTransitionDuration) * 1000,
      gap: gridGap,
      live: false,
      // TODO: this uses matchMedia internally, since we also use it, there is some redundancy
      breakpoints: getSplideBreakpoints(
        this.parsedSlidesPerPage as Exclude<BreakpointCustomizable<CarouselSlidesPerPage> | 'auto', string>
      ),
      // https://splidejs.com/guides/i18n/#default-texts
      i18n: parseJSONAttribute(this.intl || {}),
      direction: getLangDirection(this.host),
    });

    this.registerSplideHandlers(this.splide);
  }

  private registerSplideHandlers(splide: Splide): void {
    splide.on('mounted', () => {
      if (this.splide.options.drag) {
        this.syncPrevNextButtons(splide);
        this.syncPagination(this.activeSlideIndex); // initial pagination
      }
    });

    splide.on('move', (activeIndex, previousIndex): void => {
      this.syncPrevNextButtons(splide);
      if (this.controlsLayout !== 'header') {
        updateBullets(this.paginationEl, this.getPageCount(), activeIndex);
      } else {
        updatePagination(this.paginationEl, this.getPageCount(), activeIndex);
      }
      this.update.emit({ activeIndex, previousIndex });
    });

    splide.on('moved', (activeIndex): void => {
      this.syncControlsColorScheme();
      if (this.suppressNextStatusAnnounce) {
        this.suppressNextStatusAnnounce = false;
        return;
      }
      // Update imperatively to avoid a Stencil re-render that would steal focus from slides/controls
      const slideLabel = splide.options.i18n?.slideLabel ?? DEFAULT_SLIDE_LABEL;
      this.slideStatusEl.textContent = getSlideStatusMessage(slideLabel, activeIndex, this.getPageCount());
    });

    splide.on('resized', this.syncControlsColorScheme);

    splide.mount();
  }

  private observeBreakpointChange(): void {
    if (typeof this.parsedSlidesPerPage === 'object') {
      observeBreakpointChange(this.host, this.updateAmountOfPages);
    }
  }

  private updateSlidesAndPagination = (): void => {
    this.slides = getSlidesAndAddAttributes(this.host);
    this.updateAmountOfPages();
  };

  private calcAmountOfPages = (): number =>
    getAmountOfPages(
      this.slides.length,
      // round to sanitize floating numbers
      getCurrentMatchingBreakpointValue(this.parsedSlidesPerPage) === 'auto'
        ? 1
        : Math.round(getCurrentMatchingBreakpointValue(this.parsedSlidesPerPage as number))
    );

  private updateAmountOfPages = (): void => {
    this.amountOfPages = this.calcAmountOfPages();
    this.syncPagination(this.splide?.index || 0);

    // splideJS needs to be refreshed to apply new 'autoWidth' option which is not supported by splideJS breakpoint feature
    if (this.splide) {
      getCurrentMatchingBreakpointValue(this.parsedSlidesPerPage) === 'auto'
        ? (this.splide.options = { autoWidth: true })
        : false;
      this.splide.refresh();
    }
  };

  private syncPrevNextButtons = (splide: Splide = this.splide): void => {
    updatePrevNextButtons(this.btnPrev, this.btnNext, splide);
    if (this.controlsLayout !== 'header') {
      // the button does not reflect its disabled state, which its hover style within the controls bar depends on
      for (const btn of [this.btnPrev, this.btnNext]) {
        btn?.classList.toggle(controlDisabledClass, btn.disabled);
      }
    }
  };

  private syncPagination = (activeIndex: number): void => {
    if (this.controlsLayout === 'header') {
      renderPagination(this.paginationEl, this.getPageCount(), activeIndex, this.splide);
    } else if (this.splide) {
      renderBullets(
        this.paginationEl,
        this.getPageCount(),
        activeIndex,
        getBulletLabel(this.splide, this.focusOnCenterSlide)
      );
    }
  };

  private observeControls(): void {
    if (this.sentinelEl !== this.observedSentinelEl) {
      this.controlsObserver?.disconnect();
      this.observedSentinelEl = this.sentinelEl;
      this.isControlsFloating = false;

      if (this.sentinelEl) {
        // the controls bar floats above the slides as long as their end is below the position the bar sticks to
        this.controlsObserver = new IntersectionObserver(
          (entries) => {
            const { isIntersecting, boundingClientRect } = entries.at(-1);
            this.isControlsFloating = !isIntersecting && boundingClientRect.top > 0;
            this.syncControlsColorScheme();
          },
          { rootMargin: `0px 0px -${Number.parseFloat(getComputedStyle(this.controlsEl).bottom) || 0}px 0px` }
        );
        this.controlsObserver.observe(this.sentinelEl);
      }
    }
    this.syncControlsColorScheme();
  }

  private syncControlsColorScheme = (): void => {
    // the bar is above the slides while it floats, the frosted buttons of the edges layout always are
    const isEdgesFrosted = this.controlsBackground === 'frosted' && this.controlsLayout === 'edges';
    const controls: [HTMLElement, boolean][] = [
      [this.controlsEl, this.isControlsFloating],
      [this.btnPrev, isEdgesFrosted],
      [this.btnNext, isEdgesFrosted],
    ];

    for (const [el, isAboveSlides] of controls) {
      if (el) {
        const colorScheme = isAboveSlides && getColorSchemeBelowControls(el, this.splideSlides, this.slides);

        // The color scheme of slides that follow the page is the one the controls inherit as well. It is not copied,
        // so that the controls keep following the page when its color scheme changes.
        if (colorScheme && colorScheme !== getComputedStyle(this.host).colorScheme) {
          el.style.setProperty(cssVariableControlsColorScheme, colorScheme);
        } else {
          el.style.removeProperty(cssVariableControlsColorScheme);
        }
      }
    }
  };

  private onBulletClick = (e: MouseEvent): void => {
    const index = Array.from(this.paginationEl.children).indexOf(e.target as HTMLElement);
    if (index >= 0) {
      this.splide.go(index);
    }
  };

  private onNextKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Tab' && !e.shiftKey) {
      const activeSlide = this.splideSlides.at(this.splide.index);
      activeSlide.focus();
      e.preventDefault();
    }
  };

  private getPageCount = (): number => (this.focusOnCenterSlide ? this.slides.length : this.amountOfPages);

  private onSplideFocusIn = (e: FocusEvent & { target: HTMLElement }): void => {
    const { target, relatedTarget } = e;
    const { index: splideIndex } = this.splide;
    const slides = this.splideSlides;

    // The controls precede the slides in the tab sequence, so tabbing on from them leads to the first slide. The focus
    // moves on to the active slide instead, as it does from the next button of the header layout.
    if (
      splideIndex > 0 &&
      target === slides[0] &&
      relatedTarget instanceof Node &&
      this.host.shadowRoot.contains(relatedTarget) &&
      !this.container.contains(relatedTarget)
    ) {
      slides[splideIndex].focus();
      return;
    }

    const slideIndexOfFocusedElement = slides.findIndex(
      (slide) => slide.querySelector('slot').assignedElements()[0].contains(target) || slide.contains(target)
    ); // focussed element is slot or within slide, e.g. link or button

    const slideIsVisible = slides[slideIndexOfFocusedElement].classList.contains('is-visible');

    if (splideIndex !== slideIndexOfFocusedElement) {
      if (slideIndexOfFocusedElement > splideIndex && (!slideIsVisible || this.focusOnCenterSlide)) {
        this.suppressNextStatusAnnounce = true;
        // not necessarily the next slide: tabbing backwards, the focus enters the carousel at its last slide
        if (
          this.focusOnCenterSlide
            ? slideIndexOfFocusedElement === splideIndex + 1
            : slides[slideIndexOfFocusedElement - 1].classList.contains('is-visible')
        ) {
          slideNext(this.splide, this.amountOfPages, this.focusOnCenterSlide);
        } else {
          // the focused slide becomes the centered one, or the last one of its page
          this.splide.go(
            slideIndexOfFocusedElement - (this.focusOnCenterSlide ? 0 : (this.splide.options.perPage || 1) - 1)
          );
        }
      } else if (slideIndexOfFocusedElement < splideIndex) {
        this.suppressNextStatusAnnounce = true;
        // not necessarily the previous slide: the focus can enter the carousel at any slide before the active one
        this.splide.go(slideIndexOfFocusedElement);
      }
    }
  };

  private observeSlides(): void {
    // splide sets attributes everytime it slides or slides are added, which we need to adjust after wards
    observeChildren(this.container, () => {
      for (const el of this.splideSlides) {
        el.removeAttribute('aria-hidden');
        el.setAttribute('tabindex', '0');
      }
    }, ['aria-hidden']);
  }
}
