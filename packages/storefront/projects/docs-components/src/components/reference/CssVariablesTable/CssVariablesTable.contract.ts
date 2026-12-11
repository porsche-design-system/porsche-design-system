import type { CssVariableMeta } from '@porsche-design-system/stylesheets/meta';

export type CssVariablesTableProps = {
  /** A flat list or a record of CSS variable meta entries to render. */
  variables: CssVariableMeta[] | Record<string, CssVariableMeta>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
