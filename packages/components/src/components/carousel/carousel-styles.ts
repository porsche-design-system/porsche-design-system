import {
  getMediaQueryMin,
  gridBasicOffset,
  gridExtendedOffset,
  gridFullOffset,
  gridWideOffset,
  motionDurationModerate,
} from '@porsche-design-system/emotion';
import type { JssStyle } from 'jss';
import {
  addImportantToEachRule,
  addImportantToRule,
  forcedColorsMediaQuery,
  getFocusBaseStyles,
  getHiddenTextJssStyle,
  getTransition,
  hostHiddenStyles,
  hoverMediaQuery,
  preventFoucOfNestedElementsStyles,
} from '../../styles';
import {
  blurFrosted,
  colorCanvas,
  colorContrastMedium,
  colorFrosted,
  colorFrostedStrong,
  colorPrimary,
  colorSurface,
  fontPorscheNext,
  fontWeightNormal,
  leadingNormal,
  radius3Xl,
  radiusFull,
  ref,
  spacingFluidMd,
  spacingFluidSm,
  spacingStatic2Xs,
  spacingStaticLg,
  spacingStaticMd,
  spacingStaticSm,
  spacingStaticXs,
  typescale2Xl,
  typescaleSm,
  typescaleXl,
} from '@porsche-design-system/stylesheets';
import type { BreakpointCustomizable } from '../../types';
import { buildResponsiveBooleanStyles, getCss } from '../../utils';
import type {
  CarouselAlignControls,
  CarouselAlignHeader,
  CarouselAlignSlides,
  CarouselControlsBackground,
  CarouselControlsLayout,
  CarouselHeadingSize,
  CarouselWidth,
} from './carousel-utils';

/**
 * @css-variable {"name": "--p-carousel-px", "description": "Defines the logical inline start and end padding of the carousel, the extra space is used to show parts of the next/previous slide. When used then the prop `width` has no effect anymore.", "defaultValue": ""}
 */
export const cssVarPaddingInline = '--p-carousel-px';

/**
 * @css-variable {"name": "--p-carousel-ps", "description": "Defines the logical inline start padding of the carousel, the extra space is used to show parts of the next/previous slide. Needs to be used in combination with `--p-carousel-px` or `--p-carousel-pe`. When used then the prop `width` has no effect anymore.", "defaultValue": ""}
 */
export const cssVarPaddingInlineStart = '--p-carousel-ps';

/**
 * @css-variable {"name": "--p-carousel-pe", "description": "Defines the logical inline end padding of the carousel, the extra space is used to show parts of the next/previous slide. Needs to be used in combination with `--p-carousel-px` or `--p-carousel-ps`. When used then the prop `width` has no effect anymore.", "defaultValue": ""}
 */
export const cssVarPaddingInlineEnd = '--p-carousel-pe';

/**
 * @css-variable {"name": "--p-carousel-prev-next-color-scheme", "description": "Color Scheme applied to the navigation (prev/next buttons), and to the whole controls bar unless `controlsLayout` is `header`. It overrides the color scheme a `frosted` controls bar takes over from the slides it floats above."}
 */
const cssVariablePrevNextColorScheme = '--p-carousel-prev-next-color-scheme';
/** Color scheme of the slides the controls bar floats above. */
export const cssVariableControlsColorScheme = '--_p-carousel-a';

/**
 * @css-variable {"name": "--p-carousel-border-radius", "description": "Sets the border radius of each carousel slide.", "defaultValue": "var(--p-radius-large, var(--p-radius-4xl))"}
 */

export const cssVariableGradientColorWidth = '--p-gradient-color-width';
export const carouselTransitionDuration = motionDurationModerate;
export const paginationInfiniteStartCaseClass = 'pagination--infinite';
export const bulletClass = 'bullet';
export const bulletActiveClass = 'bullet--active';
export const bulletInfiniteClass = 'bullet--infinite';
export const bulletHiddenClass = 'bullet--hidden';
export const controlDisabledClass = 'control--disabled';

const paginationVisibleBulletCount = 5;
const paginationBulletSize = '8px';
const paginationInfiniteBulletSize = '4px';
const paginationActiveBulletSize = '20px';

const paginationGap = '8px';
const paginationWidth = `calc(${paginationActiveBulletSize} + ${paginationBulletSize} * ${
  paginationVisibleBulletCount - 1
} + ${paginationGap} * ${paginationVisibleBulletCount - 1})`; // Width for one active bullet + width of inactive bullets + spacing

const paginationInset = '8px'; // Used to increase clickable area on touch devices
const paginationGapLarge = '16px';
const paginationWidthLarge = `calc(${paginationActiveBulletSize} + ${paginationBulletSize} * ${
  paginationVisibleBulletCount - 1
} + ${paginationGapLarge} * ${paginationVisibleBulletCount - 1} + 2 * ${paginationInset})`; // Width for one active bullet + width of inactive bullets + spacing

const selectorHeading = '.heading';
const selectorDescription = 'p,::slotted([slot="description"])';
const mediaQueryS = getMediaQueryMin('s');
const mediaQueryXXL = getMediaQueryMin('xxl');
const mediaQueryPointerCoarse = '@media (pointer: coarse)';
const mediaQueryReducedMotion = '@media (prefers-reduced-motion: reduce)';

// bullets of the controls bar
const controlsBulletSize = '24px'; // minimum target size of WCAG 2.2 SC 2.5.8
const controlsBulletActiveSize = '36px';

// background of the buttons and the pagination without a rail, and of the rail unless it is frosted
const controlsBackgroundMap: Record<CarouselControlsBackground, string> = {
  canvas: ref(colorCanvas),
  surface: ref(colorSurface),
  frosted: ref(colorFrostedStrong),
};

const frostedJssStyle: JssStyle = {
  WebkitBackdropFilter: ref(blurFrosted),
  backdropFilter: ref(blurFrosted),
};

const spacingMap: Record<CarouselWidth, { base: string; s: string; xxl: string }> = {
  basic: gridBasicOffset,
  extended: gridExtendedOffset,
  wide: gridWideOffset,
  full: {
    base: gridFullOffset,
    s: gridFullOffset,
    xxl: gridFullOffset,
  },
};

const backfaceVisibilityJssStyle: JssStyle = {
  backfaceVisibility: 'hidden',
  WebkitBackfaceVisibility: 'hidden',
};

const gradientMask = `linear-gradient(90deg,transparent 20%,#000 ${ref(cssVariableGradientColorWidth, '33%')} calc(100% - ${ref(cssVariableGradientColorWidth, '33%')}),transparent 80%)`;

export const getComponentCss = (
  gradient: boolean,
  hasHeading: boolean,
  hasDescription: boolean,
  hasControlsSlot: boolean,
  headingSize: CarouselHeadingSize,
  width: CarouselWidth,
  hasPagination: BreakpointCustomizable<boolean>,
  isInfinitePagination: boolean,
  alignHeader: CarouselAlignHeader,
  hasNavigation: boolean,
  alignControls: CarouselAlignControls,
  controlsBackground: CarouselControlsBackground,
  isCompact: boolean,
  isSticky: boolean,
  controlsLayout: CarouselControlsLayout,
  alignSlides: CarouselAlignSlides
): string => {
  const isHeaderAlignCenter = alignHeader === 'center';
  // the deprecated alignHeader centers the slides as well
  const isSlidesAlignCenter = alignSlides === 'center' || isHeaderAlignCenter;
  const isFrosted = controlsBackground === 'frosted';
  // the deprecated layout with the buttons above the slides, which none of the styles of the controls apply to
  const isHeaderLayout = controlsLayout === 'header';
  // with the edges layout the buttons are placed above the slides, only the pagination is left below them
  const isEdgesLayout = controlsLayout === 'edges';
  const hasRail = controlsLayout === 'rail';
  const edgeInset = ref(isCompact ? spacingStaticSm : spacingStaticMd);
  // As within the tabs bar, the rail has an inset, by which the controls on it are smaller, so that the bar keeps its
  // height with and without a rail.
  const railInset = isCompact ? `calc(3 * ${ref(spacingStatic2Xs)})` : ref(spacingStaticXs);
  const controlPadding = isCompact ? `calc(6 * ${ref(spacingStatic2Xs)})` : ref(spacingStaticMd);
  // a frosted rail has the background of the frosted tabs bar and accordion, which is lighter than the one of a button
  const railBackground = isFrosted ? ref(colorFrosted) : controlsBackgroundMap[controlsBackground];
  const hasLegacyPagination = hasPagination && isHeaderLayout;

  return getCss({
    '@global': {
      ':host': {
        display: 'flex',
        ...addImportantToEachRule({
          gap: ref(spacingFluidMd), // TODO: maybe it's better to style by margin on .splide, then styles would be part of shadow dom
          flexDirection: 'column',
          boxSizing: 'content-box', // ensures padding is added to host instead of subtracted
          ...hostHiddenStyles,
        }),
      },
      ...preventFoucOfNestedElementsStyles,
      ...(hasControlsSlot && {
        'slot[name="controls"]': {
          display: 'block',
          gridColumn: '1/-1',
          gridRowStart: 3,
          alignSelf: 'center', // ensures vertical alignment to prev/next buttons
          justifySelf: alignControls !== 'auto' ? alignControls : isHeaderAlignCenter ? 'center' : 'start',
          [mediaQueryS]: {
            gridColumn: alignControls !== 'center' && hasNavigation ? '1/2' : '1/-1',
            justifySelf:
              alignControls !== 'auto' ? alignControls : isHeaderAlignCenter && !hasNavigation ? 'center' : 'start',
          },
        },
      }),
      ...addImportantToEachRule({
        '::slotted': {
          '&(*)': {
            borderRadius: ref('--p-carousel-border-radius', ref(radius3Xl)),
          },
        },
        // TODO: maybe it's better to style with slot[name="heading"] and slot[name="description"] instead, then styles would be part of shadow dom
        // .heading,p,::slotted([slot=description])
        ...((hasHeading || hasDescription) && {
          [`${selectorHeading},${selectorDescription}`]: {
            gridColumn: '1/-1',
            color: ref(colorPrimary),
            ...(isHeaderAlignCenter && {
              textAlign: 'center', // relevant in case heading or description becomes multiline
              justifySelf: 'center', // relevant for horizontal alignment of heading and description in case max-width applies
            }),
          },
        }),
        ...(hasHeading && {
          [selectorHeading]: {
            maxWidth: '56.25rem',
            margin: `0 0 ${hasDescription ? 0 : ref(spacingFluidMd)}`,
            font: `${ref(fontWeightNormal)} ${headingSize === 'xx-large' ? ref(typescale2Xl) : ref(typescaleXl)} / ${ref(leadingNormal)} ${ref(fontPorscheNext)}`,
          },
          '::slotted([slot=heading])': {
            margin: 0, // reset ua-style
            font: `${ref(fontWeightNormal)} ${headingSize === 'xx-large' ? ref(typescale2Xl) : ref(typescaleXl)} / ${ref(leadingNormal)} ${ref(fontPorscheNext)}`,
          },
        }),
        // p,::slotted([slot=description])
        ...(hasDescription && {
          [selectorDescription]: {
            maxWidth: '34.375rem',
            margin: `${ref(spacingFluidSm)} 0 ${ref(spacingFluidMd)}`,
            font: `${ref(fontWeightNormal)} ${ref(typescaleSm)} / ${ref(leadingNormal)} ${ref(fontPorscheNext)}`,
          },
        }),
      }),
    },
    header: {
      display: 'grid',
      paddingInlineStart: ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].base)),
      paddingInlineEnd: ref(cssVarPaddingInlineEnd, ref(cssVarPaddingInline, spacingMap[width].base)),
      [mediaQueryS]: {
        gridTemplateColumns: 'minmax(0px,1fr) auto',
        paddingInlineStart: ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].s)),
        paddingInlineEnd: ref(cssVarPaddingInlineEnd, ref(cssVarPaddingInline, spacingMap[width].s)),
        ...(hasNavigation && { columnGap: ref(spacingStaticMd) }),
      },
      [mediaQueryXXL]: {
        paddingInlineStart: ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].xxl)),
        paddingInlineEnd: ref(cssVarPaddingInlineEnd, ref(cssVarPaddingInline, spacingMap[width].xxl)),
      },
    },
    nav: {
      display: 'none',
      [mediaQueryS]: {
        gridRowStart: '3',
        gridColumnEnd: '-1',
        display: 'flex',
        gap: ref(spacingStaticXs),
        alignSelf: 'flex-start', // relevant in case slot="header" becomes higher than nav group
      },
      colorScheme: ref(cssVariablePrevNextColorScheme),
    },
    btn: {
      padding: ref(spacingStaticSm),
    },
    'skip-link': {
      // :focus must be used in this case, because :focus-visible is just matched on the focusable element itself, not on the host element.
      '&:not(:focus)': {
        opacity: 0,
        pointerEvents: 'none',
      },
      // without a header the skip link is shown above the start of the slides, on every viewport
      ...(!isHeaderLayout && {
        position: 'absolute',
        zIndex: 2, // above the slides and the controls
        top: isSticky ? ref(spacingFluidMd) : edgeInset, // the body starts above the slides when sticky
        insetInlineStart: `calc(${ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].base))} + ${edgeInset})`,
        [mediaQueryS]: {
          insetInlineStart: `calc(${ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].s))} + ${edgeInset})`,
        },
        [mediaQueryXXL]: {
          insetInlineStart: `calc(${ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].xxl))} + ${edgeInset})`,
        },
      }),
    },
    'slide-status': getHiddenTextJssStyle(),
    // limits the area a sticky controls bar sticks within to the slides, so that it never covers the header
    body: {
      display: 'flex',
      flexDirection: 'column',
      gap: isHeaderLayout ? 'inherit' : '0px', // the controls bar brings the gap as its margin
      ...(!isHeaderLayout && {
        // The skip link is placed within it. As a stacking context it keeps the z-index of the skip link and of the
        // controls to itself, which precede the slides and would be painted below them otherwise.
        position: 'relative',
        zIndex: 0,
        // A sticky bar stays within the body with its margin, which is the gap to the slides. The body starts above
        // the slides by the difference, so that the bar keeps the same distance to their start as the buttons of the
        // edges layout do.
        ...(isSticky && {
          marginTop: `calc(${edgeInset} - ${ref(spacingFluidMd)})`,
        }),
      }),
    },
    ...(!isHeaderLayout && {
      // the area of the slides, which the buttons of the edges layout are placed above
      stage: {
        ...(isSticky && {
          marginTop: `calc(${ref(spacingFluidMd)} - ${edgeInset})`,
        }),
        // the slides and both buttons share the only cell of a grid, which the buttons are aligned and stick within
        ...(isEdgesLayout && {
          display: 'grid',
          gridTemplateColumns: 'minmax(0px,1fr)',
          '& > *': {
            gridArea: '1/1',
          },
        }),
      },
    }),
    splide: {
      overflow: 'hidden',
      padding: '4px 0', // for slide focus outline
      margin: '-4px 0', // for slide focus outline
      '&__track': {
        position: 'relative',
        ...(gradient && {
          WebkitMask: gradientMask,
          mask: gradientMask,
        }),
        // !important is necessary to override inline styles set by splide library
        ...addImportantToEachRule({
          paddingBlock: '0px',
          paddingInlineStart: ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].base)),
          paddingInlineEnd: ref(cssVarPaddingInlineEnd, ref(cssVarPaddingInline, spacingMap[width].base)),
          [mediaQueryS]: {
            paddingInlineStart: ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].s)),
            paddingInlineEnd: ref(cssVarPaddingInlineEnd, ref(cssVarPaddingInline, spacingMap[width].s)),
          },
          [mediaQueryXXL]: {
            paddingInlineStart: ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].xxl)),
            paddingInlineEnd: ref(cssVarPaddingInlineEnd, ref(cssVarPaddingInline, spacingMap[width].xxl)),
          },
        }),
        '&--draggable': {
          cursor: 'grab',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        },
      },
      '&__list': {
        ...backfaceVisibilityJssStyle,
        display: 'flex',
      },
      '&__slide': {
        ...backfaceVisibilityJssStyle,
        flexShrink: 0,
        transform: 'translateZ(0)', // fixes mobile safari flickering, https://github.com/nolimits4web/swiper/issues/3527#issuecomment-609088939
        borderRadius: ref('--p-carousel-border-radius', ref(radius3Xl)),
        '&:focus-visible': getFocusBaseStyles(),
      },
      '&__sr': getHiddenTextJssStyle(), // appears in the DOM when sliding
      ...(isSlidesAlignCenter && {
        '&:not(.is-overflow) .splide__list': {
          justifyContent: 'center',
        },
        '&:not(.is-overflow) .splide__slide:last-child': {
          marginInlineEnd: addImportantToRule('0'),
        },
      }),
    },
    ...(isEdgesLayout && {
      'control--prev': {
        justifySelf: 'start',
        [mediaQueryS]: {
          marginInlineStart: `calc(${ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].s))} + ${edgeInset})`,
        },
        [mediaQueryXXL]: {
          marginInlineStart: `calc(${ref(cssVarPaddingInlineStart, ref(cssVarPaddingInline, spacingMap[width].xxl))} + ${edgeInset})`,
        },
      },
      'control--next': {
        justifySelf: 'end',
        [mediaQueryS]: {
          marginInlineEnd: `calc(${ref(cssVarPaddingInlineEnd, ref(cssVarPaddingInline, spacingMap[width].s))} + ${edgeInset})`,
        },
        [mediaQueryXXL]: {
          marginInlineEnd: `calc(${ref(cssVarPaddingInlineEnd, ref(cssVarPaddingInline, spacingMap[width].xxl))} + ${edgeInset})`,
        },
      },
    }),
    ...(!isHeaderLayout && {
      controls: {
        // the bar precedes the slides in the tab sequence and is placed below them
        order: 1,
        zIndex: 1,
        // A margin instead of the gap of the body, since a sticky element stays within its containing block with its
        // margin: the bar keeps this distance to the top of the slides as well, while only their start is in the viewport.
        marginTop: ref(spacingFluidMd),
        ...(isSticky && {
          position: 'sticky', // floats above the slides until the end of the carousel is in the viewport
          bottom: ref(spacingStaticLg),
        }),
        alignSelf: 'center',
        // with the edges layout the bar holds the pagination only, so it leaves no room where the pagination is hidden
        ...(isEdgesLayout
          ? buildResponsiveBooleanStyles(hasPagination, (hasPaginationValue: boolean) => ({
              display: hasPaginationValue ? 'flex' : 'none',
            }))
          : { display: 'flex' }),
        alignItems: 'center',
        // on a rail the gap equals the inset of the rail, so that hovered controls are as far apart as from its edge
        gap: ref(hasRail || isCompact ? spacingStaticXs : spacingStaticSm),
        borderRadius: ref(radiusFull),
        colorScheme: ref(cssVariablePrevNextColorScheme, ref(cssVariableControlsColorScheme)),
        ...(hasRail && {
          padding: railInset,
          background: railBackground,
          ...(isFrosted && frostedJssStyle),
          ...forcedColorsMediaQuery({
            outline: '1px solid CanvasText',
          }),
        }),
      },
      ...((isEdgesLayout || hasRail || !isFrosted) && {
        control: {
          ...(isEdgesLayout && {
            display: 'none', // as the buttons above the slides, which are hidden on small viewports too
            [mediaQueryS]: {
              display: 'block',
            },
            alignSelf: 'center',
            // positioned to be painted above the slides, sticky to stay within the viewport while the slides are higher
            position: isSticky ? 'sticky' : 'relative',
            zIndex: 1,
            ...(isSticky && {
              top: ref(spacingStaticLg),
              bottom: ref(spacingStaticLg),
              // keeps the distance to the start and the end of the slides the buttons have to their edges
              marginBlock: edgeInset,
            }),
            colorScheme: ref(cssVariablePrevNextColorScheme, ref(cssVariableControlsColorScheme)),
          }),
          // The frosted button without a rail is the button as it comes, hover included. Any other gets its background
          // from the rail or from its host, since the one of the button itself is the same in every state: it is
          // transparent and becomes frosted on hover, as the tabs of the tabs bar do.
          ...((hasRail || !isFrosted) && {
            '--p-button-bg': 'transparent',
            ...(hasRail
              ? {
                  '--p-button-px': `calc(${controlPadding} - ${railInset})`,
                  '--p-button-py': `calc(${controlPadding} - ${railInset})`,
                }
              : { background: controlsBackgroundMap[controlsBackground] }),
            // The button blurs its backdrop, which shows once its own background is transparent: the blur draws the
            // surroundings of the bar into the button, and paints the background of a frosted rail a second time.
            [blurFrosted]: 'none',
            ...hoverMediaQuery({
              [`&:hover:not(.${controlDisabledClass})`]: {
                '--p-button-bg': ref(colorFrosted),
              },
            }),
          }),
        },
      }),
      // a disabled button fades as a whole, background included, which only the button itself can do
      ...(!hasRail &&
        !isFrosted && {
          [controlDisabledClass]: {
            '--p-button-bg': controlsBackgroundMap[controlsBackground],
            background: 'transparent',
            [blurFrosted]: 'inherit',
          },
        }),
      ...(hasPagination && {
        pagination: {
          ...buildResponsiveBooleanStyles(hasPagination, (hasPaginationValue: boolean) => ({
            display: hasPaginationValue ? 'flex' : 'none',
          })),
          alignItems: 'center',
          borderRadius: ref(radiusFull),
          // on a rail the pagination has no padding, so that the buttons are close to it
          ...(!hasRail && {
            padding: controlPadding,
            background: controlsBackgroundMap[controlsBackground],
            ...(isFrosted && frostedJssStyle),
            ...forcedColorsMediaQuery({
              outline: '1px solid CanvasText',
            }),
          }),
          // the bullets are rendered on the client
          '&:empty': {
            display: 'none',
          },
        },
        [bulletClass]: {
          all: 'unset',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: controlsBulletSize,
          height: controlsBulletSize,
          borderRadius: ref(radiusFull),
          cursor: 'pointer',
          transition: `${getTransition('width')}, ${getTransition('visibility')}`,
          // on hover a bullet gets the color of the bullet of the current page
          ...hoverMediaQuery({
            '&:hover::before': {
              background: ref(colorPrimary),
            },
          }),
          '&::before': {
            content: '""',
            width: paginationBulletSize,
            height: paginationBulletSize,
            borderRadius: ref(radiusFull),
            background: ref(colorContrastMedium),
            transition: `${getTransition('background-color')}, ${getTransition('width')}, ${getTransition('height')}`,
            // overwrites the hover color, which is no system color and would be dropped, and the bullet with it
            ...forcedColorsMediaQuery({
              background: addImportantToRule('ButtonText'),
            }),
          },
          '&:focus-visible': getFocusBaseStyles(),
          [mediaQueryReducedMotion]: {
            '&,&::before': {
              transition: 'none',
            },
          },
        },
        [bulletActiveClass]: {
          width: controlsBulletActiveSize,
          '&::before': {
            width: paginationActiveBulletSize,
            background: ref(colorPrimary),
            ...forcedColorsMediaQuery({
              background: 'ButtonText',
            }),
          },
        },
        [bulletInfiniteClass]: {
          '&::before': {
            width: paginationInfiniteBulletSize,
            height: paginationInfiniteBulletSize,
          },
        },
        [bulletHiddenClass]: {
          width: '0px',
          visibility: 'hidden', // neither focusable nor exposed to assistive technology
          '&::before': {
            width: '0px',
            height: '0px',
          },
        },
      }),
    }),
    ...(hasLegacyPagination && {
      'pagination-container': {
        ...buildResponsiveBooleanStyles(hasPagination, (hasPaginationValue: boolean) => ({
          display: hasPaginationValue ? 'flex' : 'none',
        })),
        position: 'relative',
        justifyContent: isInfinitePagination ? 'flex-start' : 'center',
        width: paginationWidth,
        left: `calc(50% - (${paginationWidth}) / 2)`,
        [mediaQueryPointerCoarse]: {
          width: paginationWidthLarge,
          left: `calc(50% - ${paginationWidthLarge} / 2)`,
        },
        overflowX: 'hidden',
      },
      pagination: {
        display: 'flex',
        alignItems: 'center',
        width: 'fit-content',
        height: paginationBulletSize, // Needed to avoid jumping when rewinding dynamically added slides
        gap: paginationGap,
        [mediaQueryPointerCoarse]: {
          height: `calc(${paginationBulletSize} + 2 * ${paginationInset})`,
          gap: paginationGapLarge,
        },
        transition: `transform ${carouselTransitionDuration}`,
      },
      [bulletClass]: {
        // Increase clickable area on touch devices
        [mediaQueryPointerCoarse]: {
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: `-${paginationInset}`,
          },
          position: 'relative',
        },
        borderRadius: ref(radiusFull),
        background: ref(colorContrastMedium),
        ...(isInfinitePagination
          ? {
              width: '0px',
              height: '0px',
              transition: `background-color ${carouselTransitionDuration}, width ${carouselTransitionDuration}, height ${carouselTransitionDuration}`,
            }
          : {
              width: paginationBulletSize,
              height: paginationBulletSize,
              transition: `background-color ${carouselTransitionDuration}, width ${carouselTransitionDuration}`,
            }),
        // on hover a bullet gets the color of the bullet of the current page
        ...hoverMediaQuery({
          cursor: 'pointer',
          '&:hover': {
            background: ref(colorPrimary),
          },
        }),
      },
      ...(isInfinitePagination && {
        [paginationInfiniteStartCaseClass]: {
          [`& > .${bulletClass}:nth-child(-n+4)`]: {
            width: paginationBulletSize,
            height: paginationBulletSize,
          },
        },
        [bulletInfiniteClass]: {
          // Necessary to override the bulletActiveClass sibling selector
          ...addImportantToEachRule({
            width: paginationInfiniteBulletSize,
            height: paginationInfiniteBulletSize,
          }),
          [`& ~ .${bulletClass}`]: {
            width: paginationBulletSize,
            height: paginationBulletSize,
          },
          [`& ~ .${bulletInfiniteClass} ~ .${bulletClass}`]: {
            width: '0px',
            height: '0px',
          },
        },
      }),
      [bulletActiveClass]: {
        background: ref(colorPrimary),
        height: paginationBulletSize,
        width: addImportantToRule(paginationActiveBulletSize),
        ...(isInfinitePagination && {
          [`& ~ .${bulletClass}`]: {
            width: paginationBulletSize,
            height: paginationBulletSize,
          },
          [`& ~ .${bulletInfiniteClass} ~ .${bulletClass}`]: {
            width: '0px',
            height: '0px',
          },
        }),
      },
    }),
  });
};
