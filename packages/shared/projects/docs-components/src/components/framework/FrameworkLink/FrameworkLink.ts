import { type FrameworkRenderContext, getFrameworkRenderContext } from '@porsche-design-system/shared/models';
import type { PhrasingContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';

export type FrameworkLinkProps = {
  /** Builds the route for a framework, e.g. ``({ framework }) => `/developing/${framework}/getting-started` ``. */
  href: (context: FrameworkRenderContext) => string;
  children: unknown;
};

/**
 * Link whose route differs per framework.
 *
 * In Markdown, the link of the framework being written, which each output resolves like any other route.
 *
 * @example
 * [React Getting Started guide](/developing/react/getting-started)
 */
export const FrameworkLink = defineMarkdownComponent<FrameworkLinkProps>(
  'FrameworkLink',
  ({ href, children }, { framework, renderChildren }) => {
    const url = href(getFrameworkRenderContext(framework));
    const blocks = renderChildren(children);
    // On lines of its own, MDX wraps the children in a paragraph, and the link is one. Within a sentence, it is a part
    // of it.
    return blocks.every((block) => block.type === 'paragraph')
      ? blocks.map((block) => ({ ...block, children: [{ type: 'link', url, children: block.children }] }))
      : [{ type: 'link', url, children: blocks as PhrasingContent[] }];
  }
);
