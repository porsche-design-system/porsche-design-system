import type { IconName } from '@porsche-design-system/icons';
import type { BlockContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';

export type ContentCalloutProps = {
  /**
   * Title of the callout; also names the landmark. Deliberately not a heading, so the page outline and its table of
   * contents keep matching the Markdown headings.
   */
  title: string;
  icon?: IconName;
  children?: unknown;
};

/**
 * Highlighted section for MDX content, e.g. to promote a shortcut above the regular instructions.
 *
 * In Markdown, a blockquote: the title is its first paragraph, in bold; the children follow as blocks. `icon` only
 * affects the Storefront.
 *
 * @example
 * > **Install with an AI agent and skip the manual steps**
 * >
 * > Let an AI coding agent do the installation for you.
 */
export const ContentCallout = defineMarkdownComponent<ContentCalloutProps>(
  'ContentCallout',
  ({ title, children }, { renderChildren }) => [
    {
      type: 'blockquote',
      children: [
        { type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: title }] }] },
        ...(renderChildren(children) as BlockContent[]),
      ],
    },
  ]
);
