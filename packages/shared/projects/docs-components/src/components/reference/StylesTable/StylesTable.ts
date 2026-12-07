import type { EmotionBranch } from '@porsche-design-system/emotion/meta';
import type { VanillaExtractBranch } from '@porsche-design-system/vanilla-extract/meta';
import { defineMarkdownComponent } from '../../../renderer/define';
import { code, inlineMarkdown, metaTable } from '../metaTable';

export type StylesTableProps = {
  /**
   * A record of branches of the Emotion or vanilla-extract catalog, not its root, because pages pass sub-trees and ad-hoc
   * groups, e.g. `emotionMeta.color.background`.
   */
  meta: Record<string, EmotionBranch | VanillaExtractBranch>;
  /** The label of the column of the names; `JS` by default. */
  columnLabel?: string;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
  /** Renders the value of each style. */
  showValue?: boolean;
};
type StylesBranch = EmotionBranch | VanillaExtractBranch;
type StylesEntry = Extract<StylesBranch, { name: string }>;

// A leaf carries a `name`; records and arrays only group.
const isEntry = (node: StylesBranch): node is StylesEntry => 'name' in node;

const flattenEntries = (node: StylesBranch): StylesEntry[] =>
  isEntry(node) ? [node] : (Array.isArray(node) ? node : Object.values(node)).flatMap(flattenEntries);

/** What a leaf has to show: its `value` (a token) or its `styles` (a utility). */
const payloadOf = (entry: StylesEntry): unknown => ('value' in entry ? entry.value : entry.styles);

/** A function has no value to show; strings and numbers are shown as they are, anything else as JSON. */
const valueOf = (payload: unknown): string | undefined => {
  if (typeof payload === 'function') {
    return undefined;
  }
  return typeof payload === 'string' || typeof payload === 'number' ? String(payload) : JSON.stringify(payload);
};

/**
 * The Emotion and vanilla-extract styles.
 *
 * In Markdown, a table of the styles with their descriptions and, unless all of them are functions, their values.
 *
 * @example
 * | JS            | Description          | Value        |
 * | ------------- | -------------------- | ------------ |
 * | `blurFrosted` | A **frosted** blur.  | `blur(32px)` |
 */
export const StylesTable = defineMarkdownComponent<StylesTableProps>(
  'StylesTable',
  ({ meta, columnLabel = 'JS', showValue }) => {
    const entries = flattenEntries(meta);
    const hasValues = showValue ?? entries.some((entry) => typeof payloadOf(entry) !== 'function');
    return metaTable(entries, [
      { label: columnLabel, cell: (entry) => code(entry.name) },
      { label: 'Description', cell: (entry) => inlineMarkdown(entry.description) },
      ...(hasValues ? [{ label: 'Value', cell: (entry: StylesEntry) => code(valueOf(payloadOf(entry))) }] : []),
    ]);
  }
);
