import { toString as toText } from 'mdast-util-to-string';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { CodeProps } from './Code.contract';

/**
 * Inline code that doesn't wrap, or a value that isn't selectable.
 *
 * In Markdown, inline code; `variant` only affects the Storefront.
 *
 * @example
 * `@mixin cjk-font-family()`
 */
export const Code = defineMarkdownComponent<CodeProps>('Code', ({ children }, { renderChildren }) => {
  const value = toText({ type: 'root', children: renderChildren(children) });
  return value ? [{ type: 'inlineCode', value }] : [];
});
