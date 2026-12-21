import { defineMarkdownComponent } from '../../../renderer/define';
import type { MarkdownOnlyProps } from './MarkdownOnly.contract';

/**
 * Content for the Markdown alone: what an agent needs and a reader of the Storefront does not, such as how the
 * components are written in a framework, which the Storefront shows with the code of every example. The counterpart of
 * `StorefrontOnly`.
 *
 * In Markdown, its content, as it is.
 */
export const MarkdownOnly = defineMarkdownComponent<MarkdownOnlyProps>(
  'MarkdownOnly',
  ({ children }, { renderChildren }) => renderChildren(children)
);
