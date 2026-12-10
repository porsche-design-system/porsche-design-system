import type { ColorSchemeClassMeta } from '@porsche-design-system/stylesheets/meta';
import type { ReactProps } from '../../../react';
import { Code } from '../../content/Code/Code';
import { InlineMarkdown } from '../InlineMarkdown';
import { MetaTable } from '../MetaTable';
import type { ColorSchemeClassesTableProps } from './ColorSchemeClassesTable.contract';

export const ColorSchemeClassesTable = ({ classes }: ReactProps<ColorSchemeClassesTableProps>) => (
  <MetaTable
    caption="List of color-scheme utility classes with their usage and descriptions."
    items={classes}
    getKey={(schemeClass) => schemeClass.selector}
    columns={[
      { label: 'CSS class', cell: (schemeClass) => <Code variant="nowrap">{schemeClass.selector}</Code> },
      { label: 'Usage', cell: (schemeClass) => <Code variant="value">{schemeClass.usage}</Code>, multiline: true },
      {
        label: 'Description',
        cell: (schemeClass) => <InlineMarkdown>{schemeClass.description}</InlineMarkdown>,
        multiline: true,
      },
    ]}
  />
);
