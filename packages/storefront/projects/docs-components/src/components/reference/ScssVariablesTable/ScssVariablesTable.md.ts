import { defineMarkdownComponent } from '../../../renderer/define';
import { code, entriesOf, inlineMarkdown, metaTable } from '../metaTable.md';
import type { ScssVariablesTableProps } from './ScssVariablesTable.contract';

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
