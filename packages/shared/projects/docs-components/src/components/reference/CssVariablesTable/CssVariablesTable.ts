import type { CssVariableMeta } from '@porsche-design-system/stylesheets/meta';
import { defineMarkdownComponent } from '../../../renderer/define';
import { code, entriesOf, inlineMarkdown, metaTable } from '../metaTable';

export type CssVariablesTableProps = {
  /** A flat list or a record of CSS variable meta entries to render. */
  variables: CssVariableMeta[] | Record<string, CssVariableMeta>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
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
