import type { ColorSchemeClassMeta } from '@porsche-design-system/stylesheets/meta';
import { defineMarkdownComponent } from '../../../renderer/define';
import { code, inlineMarkdown, metaTable } from '../metaTable';

export type ColorSchemeClassesTableProps = {
  classes: ColorSchemeClassMeta[];
};
/**
 * The color scheme classes of the stylesheets.
 *
 * In Markdown, a table of the classes with their usage and descriptions.
 *
 * @example
 * | CSS class      | Usage                 | Description                 |
 * | -------------- | --------------------- | --------------------------- |
 * | `.scheme-dark` | `class="scheme-dark"` | Forces the dark color scheme. |
 */
export const ColorSchemeClassesTable = defineMarkdownComponent<ColorSchemeClassesTableProps>(
  'ColorSchemeClassesTable',
  ({ classes }) =>
    metaTable(classes, [
      { label: 'CSS class', cell: (schemeClass) => code(schemeClass.selector) },
      { label: 'Usage', cell: (schemeClass) => code(schemeClass.usage) },
      { label: 'Description', cell: (schemeClass) => inlineMarkdown(schemeClass.description) },
    ])
);
