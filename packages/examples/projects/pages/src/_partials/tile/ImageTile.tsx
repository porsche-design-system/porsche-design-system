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

type ImageTileProps = TileProps & {
  /** What the tile leads to, which names the tile and its link. */
  heading: string;
  tag?: TileHeadingTag;
  /** The size of the heading – the tile is designed with `xl`, a page showing several of them may take one smaller. */
  size?: 'lg' | 'xl';
  /**
   * The distance of the link and the heading to the edges of the tile: `md` as the tile is designed, `lg` for a large
   * tile – or one per breakpoint, since the ratio of the tile is set per breakpoint as well.
   */
  padding?: TilePadding;
  href: string;
  image: TileImageSource & { alt: string };
};

/** A category with a mood image: the image covers the tile, an icon-only link sits at the top, the heading at the bottom. */
export const ImageTile = ({
  as: Root = 'div',
  class: placement,
  aspect = 'aspect-square',
  heading,
  tag = 'h2',
  size = 'xl',
  padding = 'md',
  href,
  image,
}: ImageTileProps) => (
  <>
    <Comment>{tileComments.coverTile}</Comment>
    <Comment>{tileComments.darkScheme}</Comment>
    <Comment>{tileComments.ownHeight}</Comment>
    <Root
      class={joinClasses(
        placement,
        'self-start group relative isolate grid grid-rows-[minmax(0,1fr)_auto]',
        aspect,
        'rounded-3xl scheme-only-dark [--p-link-cover-radius:var(--radius-3xl)]'
      )}
    >
      <GradientMedia>
        <ZoomImage class="absolute inset-0 size-full object-cover" {...image} />
      </GradientMedia>
      <Comment>{tileComments.coverLink}</Comment>
      <p-link
        class={joinClasses('col-start-1 row-start-1 self-start justify-self-end', getPaddingClasses(padding, 'topEnd'))}
        variant="secondary"
        icon="arrow-up-right"
        hide-label="true"
        compact="true"
        cover={true}
      >
        <a href={href}>{heading}</a>
      </p-link>
      <div class={joinClasses('col-start-1 row-start-2', getPaddingClasses(padding, 'box'))}>
        <p-heading tag={tag} size={size}>
          {heading}
        </p-heading>
      </div>
    </Root>
  </>
);
