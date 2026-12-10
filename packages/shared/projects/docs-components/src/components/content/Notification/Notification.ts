import type { Framework } from '@porsche-design-system/shared/models';
import type { BlockContent, Paragraph } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';

export type NotificationProps = {
  heading?: string;
  headingTag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  state?: 'warning' | 'error' | 'success' | 'info';
  /** Shows the notification only for these frameworks, e.g. for a React specific hint. */
  frameworks?: Framework[];
  children?: unknown;
};

/**
 * A notice with an optional heading.
 *
 * In Markdown, a blockquote: the heading, if set, is its first paragraph, in bold; the children follow as blocks. With
 * `frameworks`, only the Markdown of those frameworks has it. `state` and `headingTag` only affect the Storefront.
 *
 * @example
 * > **Note**
 * >
 * > See [Partials](/partials/introduction).
 */
export const Notification = defineMarkdownComponent<NotificationProps>(
  'Notification',
  ({ heading, frameworks, children }, { framework, renderChildren }) => {
    if (frameworks && !frameworks.includes(framework)) {
      return [];
    }
    const headingParagraph: Paragraph[] = heading
      ? [{ type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: heading }] }] }]
      : [];
    return [{ type: 'blockquote', children: [...headingParagraph, ...(renderChildren(children) as BlockContent[])] }];
  }
);
