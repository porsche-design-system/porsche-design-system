import type { ScssVariable } from '@porsche-design-system/scss';

export type ScssVariablesTableProps = {
  /** A flat list or a record of scss variable meta entries to render. */
  variables: ScssVariable[] | Record<string, ScssVariable>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
