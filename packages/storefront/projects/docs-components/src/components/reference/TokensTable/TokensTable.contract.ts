import type { TokenMeta } from '@porsche-design-system/tokens-meta';

export type TokensTableProps = {
  meta: Record<string, TokenMeta>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
