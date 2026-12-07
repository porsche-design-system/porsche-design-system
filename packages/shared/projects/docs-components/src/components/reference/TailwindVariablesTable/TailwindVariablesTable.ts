import type { TailwindThemeVariable } from '@porsche-design-system/tailwindcss';
import { defineMarkdownComponent } from '../../../renderer/define';
import { code, entriesOf, inlineMarkdown, metaTable } from '../metaTable';

export type TailwindVariablesTableProps = {
  /** A flat list or a record of Tailwind theme variable meta entries to render. */
  variables: TailwindThemeVariable[] | Record<string, TailwindThemeVariable>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
/**
 * Tailwind CSS theme variables.
 *
 * In Markdown, a table of the variables with the classes they generate, their descriptions and values.
 *
 * @example
 * | Tailwind CSS variable | Tailwind CSS class | Description          | Value        |
 * | --------------------- | ------------------ | -------------------- | ------------ |
 * | `--blur-frosted`      | `blur-frosted`     | A **frosted** blur.  | `blur(32px)` |
 */
export const TailwindVariablesTable = defineMarkdownComponent<TailwindVariablesTableProps>(
  'TailwindVariablesTable',
  ({ variables }) =>
    metaTable(entriesOf(variables), [
      { label: 'Tailwind CSS variable', cell: (variable) => code(variable.property) },
      {
        label: 'Tailwind CSS class',
        cell: (variable) =>
          (variable.classes ?? []).flatMap((className, index) => [
            ...(index > 0 ? [{ type: 'text' as const, value: ' ' }] : []),
            ...code(className),
          ]),
      },
      { label: 'Description', cell: (variable) => inlineMarkdown(variable.description) },
      { label: 'Value', cell: (variable) => code(String(variable.value)) },
    ])
);
