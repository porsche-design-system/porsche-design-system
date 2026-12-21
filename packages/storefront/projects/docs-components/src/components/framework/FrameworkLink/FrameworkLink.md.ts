import { getFrameworkRenderContext } from '@porsche-design-system/shared/models';
import type { PhrasingContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { FrameworkLinkProps } from './FrameworkLink.contract';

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
    // The children are one paragraph, written by MDX or wrapped around their text. The link takes its content and is a
    // part of the sentence it stands in; on lines of its own, it becomes a paragraph like any text.
    const content = renderChildren(children).flatMap((block) =>
      block.type === 'paragraph' ? block.children : [block as PhrasingContent]
    );
    return content.length > 0 ? [{ type: 'link', url, children: content }] : [];
  }
);
