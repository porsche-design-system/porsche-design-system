import { Comment } from '../Comment.tsx';
import { tileComments } from './blocks/comments.ts';
import { GradientMedia } from './blocks/GradientMedia.tsx';
import {
  getPaddingClasses,
  joinClasses,
  type TileHeadingTag,
  type TileImageSource,
  type TilePadding,
  type TileProps,
} from './blocks/shared.ts';
import { ZoomImage } from './blocks/ZoomImage.tsx';

type CallToActionTileProps = TileProps & {
  heading: string;
  tag?: TileHeadingTag;
  text: string;
  /** What sets the tile apart from the ones next to it, e.g. "Popular" – a tag in its upper corner. */
  tagLabel?: string;
  /**
   * The color scheme of the frosted tag: the `dark` one of the tile, or `light` on an image that is bright at the top.
   * The tag is translucent, so it keeps its contrast only while the image behind it suits its scheme and the gradient
   * of the text does not reach it – which it does in a narrow tile and at a large text size.
   */
  tagScheme?: 'dark' | 'light';
  /**
   * The distance of the tag and the text to the edges of the tile: `lg` as the tile is designed, `md` for a small
   * one – or one per breakpoint.
   */
  padding?: TilePadding;
  /**
   * Fills the height of the row the tile stands in, for tiles of equal height next to each other, such as the slides
   * of a carousel – by default a tile is as high as its aspect ratio or its content asks for.
   */
  stretch?: boolean;
  /** The action the tile calls for – its link covers the tile. */
  link: { label: string; href: string };
  /** The mood image, decorative. */
  image: TileImageSource;
};

/**
 * A service promoted with a mood image: the image covers the tile, the heading, a text and the link lie on it, and a
 * tag where the tile has one.
 *
 * The placement goes to a wrapper around the tile, which is the container its aspect ratio follows.
 */
export const CallToActionTile = ({
  as: Root = 'div',
  class: placement,
  aspect,
  heading,
  tag = 'h2',
  text,
  tagLabel,
  tagScheme = 'dark',
  padding = 'lg',
  stretch = false,
  link,
  image,
}: CallToActionTileProps) => (
  <>
    <Comment>{tileComments.container}</Comment>
    <Root class={joinClasses(placement, '@container', stretch && 'flex flex-col h-full')}>
      <Comment>{tileComments.coverTile}</Comment>
      <Comment>{tileComments.darkScheme}</Comment>
      {!aspect && (
        <Comment>
          Upright in a narrow column, where the text needs the height. Longer text extends the tile beyond its aspect
          ratio.
        </Comment>
      )}
      {stretch && (
        <Comment>
          Grows to the height of its wrapper, which takes the height of its row, so the tiles of a row are equally high
          when one of them exceeds its aspect ratio.
        </Comment>
      )}
      <div
        class={joinClasses(
          'group relative isolate grid',
          tagLabel ? 'grid-rows-[1fr_auto]' : 'grid-rows-[minmax(0,1fr)_auto]',
          aspect ?? 'aspect-3/4 @lg:aspect-16/9',
          stretch && 'grow',
          'rounded-3xl scheme-only-dark [--p-link-cover-radius:var(--radius-3xl)]'
        )}
      >
        <GradientMedia>
          <Comment>{tileComments.moodImage}</Comment>
          <ZoomImage class="absolute inset-0 size-full object-cover" alt="" {...image} />
        </GradientMedia>
        {tagLabel && (
          <>
            <Comment>
              Lies on the image, as far from the edges of the tile as the text below it. Its row is at least as high as
              it is, so enlarged text extends the tile rather than running below the tag.
            </Comment>
            <Comment>
              A tag does not wrap by default – it is told to here, so a long one fits a narrow tile at a large text
              size.
            </Comment>
            {tagScheme === 'light' && (
              <Comment>
                The image is bright at the top, so the tag takes the light scheme to stay readable on it.
              </Comment>
            )}
            <p-tag
              class={joinClasses(
                'col-start-1 row-start-1 self-start justify-self-start whitespace-normal',
                getPaddingClasses(padding, 'top'),
                tagScheme === 'light' && 'scheme-light'
              )}
              variant="secondary"
              compact={true}
            >
              {tagLabel}
            </p-tag>
          </>
        )}
        <div
          class={joinClasses(
            'col-start-1 row-start-2 grid justify-items-start gap-fluid-md',
            getPaddingClasses(padding, 'box')
          )}
        >
          <Comment>Keeps the lines at a readable length, however wide the tile is.</Comment>
          <div class="grid gap-fluid-sm max-w-[40ch]">
            <p-heading tag={tag} size="lg">
              {heading}
            </p-heading>
            <p-text>{text}</p-text>
          </div>
          <Comment>{tileComments.coverLink}</Comment>
          <p-link variant="secondary" cover={true}>
            <a href={link.href}>{link.label}</a>
          </p-link>
        </div>
      </div>
    </Root>
  </>
);
