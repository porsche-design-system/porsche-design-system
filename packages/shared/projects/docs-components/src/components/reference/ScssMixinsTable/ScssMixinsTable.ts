import type { ScssMixin } from '@porsche-design-system/scss';
import { defineMarkdownComponent } from '../../../renderer/define';
import { code, inlineMarkdown, metaTable } from '../metaTable';

export type ScssMixinsTableProps = {
  /** A flat list of scss mixin meta entries to render. */
  mixins: ScssMixin[];
};
/**
 * SCSS mixins.
 *
 * In Markdown, a table of the mixins, as they are included, with their descriptions.
 *
 * @example
 * | SCSS mixin                     | Description                 |
 * | ------------------------------ | --------------------------- |
 * | `@include pds-heading-large()` | The style of a large heading. |
 */
export const ScssMixinsTable = defineMarkdownComponent<ScssMixinsTableProps>('ScssMixinsTable', ({ mixins }) =>
  metaTable(mixins, [
    { label: 'SCSS mixin', cell: (mixin) => code(`@include ${mixin.name}${mixin.signature ?? ''}`) },
    { label: 'Description', cell: (mixin) => inlineMarkdown(mixin.description) },
  ])
);
