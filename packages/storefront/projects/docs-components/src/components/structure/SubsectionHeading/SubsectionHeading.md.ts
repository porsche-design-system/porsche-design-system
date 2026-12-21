import type { PhrasingContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { SubsectionHeadingProps } from './SubsectionHeading.contract';

/**
 * A `###` heading a `TableOfContents` links to, which the plain Markdown `###` is not: it has no anchor.
 *
 * In Markdown, a `###` heading, whose anchor readers derive from its text.
 *
 * @example
 * ### Call to Action
 */
export const SubsectionHeading = defineMarkdownComponent<SubsectionHeadingProps>(
  'SubsectionHeading',
  ({ children }, { renderChildren }) => [
    {
      type: 'heading',
      depth: 3,
      // Text children arrive as a paragraph, the block MDX wraps them in.
      children: renderChildren(children).flatMap((node) =>
        node.type === 'paragraph' ? node.children : [node as PhrasingContent]
      ),
    },
  ]
);
