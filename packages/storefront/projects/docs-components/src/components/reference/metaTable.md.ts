import type { PhrasingContent, RootContent, Table } from 'mdast';

/**
 * A table with one row per entry of a meta package, such as tokens or styles: what the Storefront's `MetaTable` is to
 * the React implementations. The color swatch of the Storefront has no column, the value names the color.
 */

export type MetaTableColumn<T> = {
  label: string;
  cell: (item: T) => PhrasingContent[];
};

/** A table cell is a single line. */
const oneLine = (value: string): string => value.replace(/\s*\n\s*/g, ' ');

/** A name or a value as inline code, nothing for an empty one. */
export const code = (value: string | number | undefined): PhrasingContent[] =>
  value === undefined || value === '' ? [] : [{ type: 'inlineCode', value: oneLine(String(value)) }];

const INLINE_MARKDOWN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

/**
 * The inline Markdown the meta packages write their descriptions in: `**bold**`, `` `code` `` and links, as the
 * Storefront's `InlineMarkdown` reads it.
 */
export const inlineMarkdown = (text = ''): PhrasingContent[] =>
  oneLine(text)
    .split(INLINE_MARKDOWN)
    .filter(Boolean)
    .map((part): PhrasingContent => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return { type: 'strong', children: [{ type: 'text', value: part.slice(2, -2) }] };
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return { type: 'inlineCode', value: part.slice(1, -1) };
      }
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
      return link
        ? { type: 'link', url: link[2], children: [{ type: 'text', value: link[1] }] }
        : { type: 'text', value: part };
    });

/** The entries of a flat list or a record, in their order. */
export const entriesOf = <T>(entries: T[] | Record<string, T>): T[] =>
  Array.isArray(entries) ? entries : Object.values(entries);

/** The table of the items, nothing without items. */
export const metaTable = <T>(items: T[], columns: MetaTableColumn<T>[]): RootContent[] => {
  if (items.length === 0) {
    return [];
  }
  const row = (cells: PhrasingContent[][]): Table['children'][number] => ({
    type: 'tableRow',
    children: cells.map((children) => ({ type: 'tableCell', children })),
  });
  return [
    {
      type: 'table',
      align: columns.map(() => null),
      children: [
        row(columns.map(({ label }) => [{ type: 'text', value: label }])),
        ...items.map((item) => row(columns.map(({ cell }) => cell(item)))),
      ],
    },
  ];
};
