import type { TokenMeta } from '@porsche-design-system/tokens-meta';
import { declareMarkdownComponent } from '../../../renderer/define';

export type TokensTableProps = {
  meta: Record<string, TokenMeta>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
/** Design tokens. */
export const TokensTable = declareMarkdownComponent<TokensTableProps>('TokensTable');
