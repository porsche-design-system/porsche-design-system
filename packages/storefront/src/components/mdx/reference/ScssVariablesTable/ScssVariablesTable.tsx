import type { ScssVariablesTable as ScssVariablesTableContract } from '@porsche-design-system/docs-components/reference/ScssVariablesTable';
import type { ScssVariable } from '@porsche-design-system/scss';
import type { ReactComponentOf } from '@/models/docsComponents';
import { Code } from '../../content/Code/Code';
import { InlineMarkdown } from '../InlineMarkdown';
import { MetaTable } from '../MetaTable';

export const ScssVariablesTable: ReactComponentOf<typeof ScssVariablesTableContract> = ({
  variables,
  showColorSwatch,
}) => (
  <MetaTable
    caption="List of SCSS variables with their descriptions and values."
    items={Array.isArray(variables) ? variables : Object.values(variables)}
    getKey={(variable) => variable.name}
    colorSwatch={showColorSwatch ? (variable) => String(variable.value) : undefined}
    columns={[
      { label: 'SCSS variable', cell: (variable) => <Code variant="nowrap">{variable.name}</Code> },
      {
        label: 'Description',
        cell: (variable) => <InlineMarkdown>{variable.description}</InlineMarkdown>,
        multiline: true,
      },
      { label: 'Value', cell: (variable) => <Code variant="value">{String(variable.value)}</Code>, multiline: true },
    ]}
  />
);
