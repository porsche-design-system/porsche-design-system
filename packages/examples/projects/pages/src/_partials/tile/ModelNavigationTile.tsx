import { Comment } from '../Comment.tsx';
import { Anchor } from './blocks/Anchor.tsx';
import { tileComments } from './blocks/comments.ts';
import { joinClasses, type TileHeadingTag, type TileImageSource, type TileProps } from './blocks/shared.ts';

type ModelNavigationTileProps = TileProps & {
  /** The model, which heads the tile and names its link. */
  heading: string;
  tag?: TileHeadingTag;
  href: string;
  /** The vehicle in side view – decorative, since the tile names the model. */
  image: TileImageSource;
  /** What tells the model apart from the others of the navigation, e.g. its drive. */
  tagLabel: string;
};

/**
 * A model of the navigation: its name, the vehicle and a tag, the whole tile being its link.
 *
 * The tile shows the canvas color on hover only, so it belongs on a page or a section with the surface color.
 */
export const ModelNavigationTile = ({
  as: Root = 'div',
  class: placement,
  aspect = 'aspect-16/9',
  heading,
  tag = 'h2',
  href,
  image,
  tagLabel,
}: ModelNavigationTileProps) => (
  <>
    <Comment>{tileComments.anchorTile}</Comment>
    <Comment>No background at rest, so the tile blends into its surface until it is hovered.</Comment>
    <Comment>{tileComments.ownHeight}</Comment>
    <Root
      class={joinClasses(
        placement,
        'self-start group relative isolate flex flex-col justify-between gap-fluid-xs',
        aspect,
        'rounded-3xl p-fluid-md motion-safe:transition-colors duration-sm ease-in-out hover:bg-canvas'
      )}
    >
      <Anchor href={href} label={heading} />
      <p-heading tag={tag} size="md">
        {heading}
      </p-heading>
      <Comment>{tileComments.modelImage}</Comment>
      <Comment>{tileComments.vehicleWidth}</Comment>
      <Comment>
        Moves into the room beside it while the tile is hovered, mirrored for right to left, unless the user prefers
        reduced motion.
      </Comment>
      <img
        class="self-center w-4/5 motion-safe:transition-[translate] duration-md ease-in-out motion-safe:group-hover:translate-x-static-md motion-safe:rtl:group-hover:-translate-x-static-md"
        src={image.src}
        alt=""
        width={image.width}
        height={image.height}
        loading={image.loading}
      />
      <p-tag>{tagLabel}</p-tag>
    </Root>
  </>
);
