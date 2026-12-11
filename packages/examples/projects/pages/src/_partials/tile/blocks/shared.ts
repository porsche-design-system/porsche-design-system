import type { JSX } from 'preact';

/** Where a tile sits on the page it is rendered in, which every tile partial takes from that page. */
export type TilePlacement = {
  /** The element of the tile – a list item where the page lists its tiles. */
  as?: 'div' | 'li';
  /** Where the tile sits in the layout of the page: its column, its alignment, its width limit, its span. */
  class?: string;
};

/** What a tile with an aspect ratio takes from its page – a tile sized by its content takes its placement only. */
export type TileProps = TilePlacement & {
  /**
   * The aspect ratio utilities of the tile. They replace the ratio the tile is designed in rather than adding to it,
   * since two ratios on one element would leave the choice to the order of the stylesheet.
   */
  aspect?: string;
};

/** The level of the heading of a tile – the second in a section of its own, the third below the heading of a group. */
export type TileHeadingTag = NonNullable<JSX.IntrinsicElements['p-heading']['tag']>;

/**
 * An image of a tile, with the intrinsic size the browser reserves its room with. `loading: 'lazy'` is for a tile below
 * the fold, whose image is fetched once it comes close to the viewport.
 */
export type TileImageSource = { src: string; width: number; height: number; loading?: 'lazy' };

/** Zooms the media in while the tile is hovered – `tileComments.zoom` says so in the markup. */
export const tileZoom = 'motion-safe:transition-[scale] duration-md ease-in-out motion-safe:group-hover:scale-105';

/** Joins the classes of an element in the order given, leaving out what is not set. */
export const joinClasses = (...classes: (string | false | undefined)[]): string => classes.filter(Boolean).join(' ');

const breakpoints = ['base', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const;

type Breakpoint = (typeof breakpoints)[number];
type Padding = 'md' | 'lg';

/**
 * The distance of the content of a tile to its edges: one size, or one per breakpoint, since a page sets the ratio of a
 * tile per breakpoint as well.
 */
export type TilePadding = Padding | ({ base: Padding } & Partial<Record<Breakpoint, Padding>>);

/**
 * The classes of both sizes at every breakpoint, by the sides an element keeps the padding at – written out for
 * Tailwind to find them.
 */
const paddingClasses = {
  /** A box holding the content, on all its sides. */
  box: {
    md: {
      base: 'p-fluid-md',
      xs: 'xs:p-fluid-md',
      sm: 'sm:p-fluid-md',
      md: 'md:p-fluid-md',
      lg: 'lg:p-fluid-md',
      xl: 'xl:p-fluid-md',
      '2xl': '2xl:p-fluid-md',
    },
    lg: {
      base: 'p-fluid-lg',
      xs: 'xs:p-fluid-lg',
      sm: 'sm:p-fluid-lg',
      md: 'md:p-fluid-lg',
      lg: 'lg:p-fluid-lg',
      xl: 'xl:p-fluid-lg',
      '2xl': '2xl:p-fluid-lg',
    },
  },
  /** An element in the upper corner at the end. */
  topEnd: {
    md: {
      base: 'mt-fluid-md me-fluid-md',
      xs: 'xs:mt-fluid-md xs:me-fluid-md',
      sm: 'sm:mt-fluid-md sm:me-fluid-md',
      md: 'md:mt-fluid-md md:me-fluid-md',
      lg: 'lg:mt-fluid-md lg:me-fluid-md',
      xl: 'xl:mt-fluid-md xl:me-fluid-md',
      '2xl': '2xl:mt-fluid-md 2xl:me-fluid-md',
    },
    lg: {
      base: 'mt-fluid-lg me-fluid-lg',
      xs: 'xs:mt-fluid-lg xs:me-fluid-lg',
      sm: 'sm:mt-fluid-lg sm:me-fluid-lg',
      md: 'md:mt-fluid-lg md:me-fluid-lg',
      lg: 'lg:mt-fluid-lg lg:me-fluid-lg',
      xl: 'xl:mt-fluid-lg xl:me-fluid-lg',
      '2xl': '2xl:mt-fluid-lg 2xl:me-fluid-lg',
    },
  },
  /** An element at the top, which may be as wide as the tile. */
  top: {
    md: {
      base: 'mt-fluid-md mx-fluid-md',
      xs: 'xs:mt-fluid-md xs:mx-fluid-md',
      sm: 'sm:mt-fluid-md sm:mx-fluid-md',
      md: 'md:mt-fluid-md md:mx-fluid-md',
      lg: 'lg:mt-fluid-md lg:mx-fluid-md',
      xl: 'xl:mt-fluid-md xl:mx-fluid-md',
      '2xl': '2xl:mt-fluid-md 2xl:mx-fluid-md',
    },
    lg: {
      base: 'mt-fluid-lg mx-fluid-lg',
      xs: 'xs:mt-fluid-lg xs:mx-fluid-lg',
      sm: 'sm:mt-fluid-lg sm:mx-fluid-lg',
      md: 'md:mt-fluid-lg md:mx-fluid-lg',
      lg: 'lg:mt-fluid-lg lg:mx-fluid-lg',
      xl: 'xl:mt-fluid-lg xl:mx-fluid-lg',
      '2xl': '2xl:mt-fluid-lg 2xl:mx-fluid-lg',
    },
  },
} satisfies Record<string, Record<Padding, Record<Breakpoint, string>>>;

/** The classes keeping the padding of a tile at the given sides of an element, from the smallest breakpoint on. */
export const getPaddingClasses = (padding: TilePadding, sides: keyof typeof paddingClasses): string => {
  const sizes: Partial<Record<Breakpoint, Padding>> = typeof padding === 'string' ? { base: padding } : padding;

  return joinClasses(
    ...breakpoints.map((breakpoint) => {
      const size = sizes[breakpoint];
      return size && paddingClasses[sides][size][breakpoint];
    })
  );
};
