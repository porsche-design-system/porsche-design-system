import { defineMarkdownComponent } from '../../../renderer/define';
import { code, entriesOf, inlineMarkdown, metaTable } from '../metaTable.md';
import type { CssVariablesTableProps } from './CssVariablesTable.contract';

/**
 * The CSS variables of the stylesheets.
 *
 * In Markdown, a table of the variables with their descriptions and values.
 *
 * @example
 * | CSS variable        | Description               | Value        |
 * | ------------------- | ------------------------- | ------------ |
 * | `--p-blur-frosted`  | A **frosted** blur.       | `blur(32px)` |
 */
export const CssVariablesTable = defineMarkdownComponent<CssVariablesTableProps>('CssVariablesTable', ({ variables }) =>
  metaTable(entriesOf(variables), [
    { label: 'CSS variable', cell: (variable) => code(variable.property) },
    { label: 'Description', cell: (variable) => inlineMarkdown(variable.description) },
    { label: 'Value', cell: (variable) => code(variable.value) },
  ])
);
