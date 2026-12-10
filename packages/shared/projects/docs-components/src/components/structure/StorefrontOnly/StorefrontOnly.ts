import { defineMarkdownComponent } from '../../../renderer/define';

export type StorefrontOnlyProps = {
  /** What only the Storefront shows: a sentence, or a part of one. */
  children?: unknown;
};

/**
 * Text that only makes sense on the Storefront, because it speaks about what a reader sees there: "Try pasting `1234`
 * into the example below", "(see first row in example)". Wrap the text, not a component: a component without a
 * counterpart in Markdown writes nothing itself.
 *
 * In Markdown, nothing. Its counterpart, text for the Markdown alone, is added with its first use.
 */
export const StorefrontOnly = defineMarkdownComponent<StorefrontOnlyProps>('StorefrontOnly', () => []);
