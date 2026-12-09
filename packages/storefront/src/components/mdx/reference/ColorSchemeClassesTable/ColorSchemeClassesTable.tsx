import type { ColorSchemeClassesTable as ColorSchemeClassesTableContract } from '@porsche-design-system/docs-components/reference/ColorSchemeClassesTable';
import type { ColorSchemeClassMeta } from '@porsche-design-system/stylesheets/meta';
import type { ReactComponentOf } from '@/models/docsComponents';
import { Code } from '../../content/Code/Code';
import { InlineMarkdown } from '../InlineMarkdown';
import { MetaTable } from '../MetaTable';

export const ColorSchemeClassesTable: ReactComponentOf<typeof ColorSchemeClassesTableContract> = ({ classes }) => (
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
