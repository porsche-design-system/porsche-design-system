import { toString as toText } from 'mdast-util-to-string';
import { defineMarkdownComponent } from '../../../renderer/define';

export type CodeProps = {
  /** `nowrap` keeps the code on one line, `value` marks a value that isn't meant to be selected. */
  variant?: 'nowrap' | 'value';
  children?: unknown;
};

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
