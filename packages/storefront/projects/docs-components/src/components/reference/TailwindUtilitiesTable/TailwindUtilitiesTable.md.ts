import type { TailwindUtility } from '@porsche-design-system/tailwindcss';
import { defineMarkdownComponent } from '../../../renderer/define';
import { code, inlineMarkdown, metaTable } from '../metaTable.md';
import type { TailwindUtilitiesTableProps, TailwindUtilityBranch } from './TailwindUtilitiesTable.contract';

// A leaf carries a `class`; records and arrays only group.
const isUtility = (node: TailwindUtilityBranch): node is TailwindUtility => 'class' in node;

const flattenUtilities = (node: TailwindUtilityBranch): TailwindUtility[] =>
  isUtility(node) ? [node] : (Array.isArray(node) ? node : Object.values(node)).flatMap(flattenUtilities);

/**
 * Tailwind CSS `@utility` classes.
 *
 * In Markdown, a table of the classes with their descriptions, those of a nested branch in the order of its source.
 *
 * @example
 * | Tailwind @utility CSS class | Description               |
 * | --------------------------- | ------------------------- |
 * | `prose-heading-lg`          | The style of a large heading. |
 */
export const TailwindUtilitiesTable = defineMarkdownComponent<TailwindUtilitiesTableProps>(
  'TailwindUtilitiesTable',
  ({ utilities }) =>
    metaTable(flattenUtilities(utilities), [
      { label: 'Tailwind @utility CSS class', cell: (utility) => code(utility.class) },
      { label: 'Description', cell: (utility) => inlineMarkdown(utility.description) },
    ])
);
