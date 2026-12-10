import type { TokenMeta } from '@porsche-design-system/tokens-meta';
import { defineMarkdownComponent } from '../../../renderer/define';
import { code, entriesOf, inlineMarkdown, metaTable } from '../metaTable';

export type TokensTableProps = {
  meta: Record<string, TokenMeta>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
/**
 * Design tokens.
 *
 * In Markdown, a table of the tokens with their descriptions and values.
 *
 * @example
 * | Token         | Description                             | Value        |
 * | ------------- | --------------------------------------- | ------------ |
 * | `blurFrosted` | Holds a **frosted** blur effect value.  | `blur(32px)` |
 */
export const TokensTable = defineMarkdownComponent<TokensTableProps>('TokensTable', ({ meta }) =>
  metaTable(entriesOf(meta), [
    { label: 'Token', cell: (token) => code(token.name) },
    { label: 'Description', cell: (token) => inlineMarkdown(token.description) },
    { label: 'Value', cell: (token) => code(token.value) },
  ])
);
