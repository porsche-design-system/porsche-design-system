import type { ScssVariable } from '@porsche-design-system/scss';
import { defineMarkdownComponent } from '../../../renderer/define';
import { code, entriesOf, inlineMarkdown, metaTable } from '../metaTable';

export type ScssVariablesTableProps = {
  /** A flat list or a record of scss variable meta entries to render. */
  variables: ScssVariable[] | Record<string, ScssVariable>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
/**
 * SCSS variables.
 *
 * In Markdown, a table of the variables with their descriptions and values.
 *
 * @example
 * | SCSS variable      | Description          | Value        |
 * | ------------------ | -------------------- | ------------ |
 * | `$pds-blur-frosted` | A **frosted** blur. | `blur(32px)` |
 */
export const ScssVariablesTable = defineMarkdownComponent<ScssVariablesTableProps>(
  'ScssVariablesTable',
  ({ variables }) =>
    metaTable(entriesOf(variables), [
      { label: 'SCSS variable', cell: (variable) => code(variable.name) },
      { label: 'Description', cell: (variable) => inlineMarkdown(variable.description) },
      { label: 'Value', cell: (variable) => code(String(variable.value)) },
    ])
);
