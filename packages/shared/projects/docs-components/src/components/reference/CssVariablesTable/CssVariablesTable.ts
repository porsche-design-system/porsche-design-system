import type { CssVariableMeta } from '@porsche-design-system/stylesheets/meta';
import { declareMarkdownComponent } from '../../../renderer/define';

export type CssVariablesTableProps = {
  /** A flat list or a record of CSS variable meta entries to render. */
  variables: CssVariableMeta[] | Record<string, CssVariableMeta>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
/** The CSS variables of the stylesheets. */
export const CssVariablesTable = declareMarkdownComponent<CssVariablesTableProps>('CssVariablesTable');
