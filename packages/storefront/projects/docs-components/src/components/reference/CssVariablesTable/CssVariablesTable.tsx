import type { CssVariableMeta } from '@porsche-design-system/stylesheets/meta';
import type { ReactProps } from '../../../react';
import { Code } from '../../content/Code/Code';
import { InlineMarkdown } from '../InlineMarkdown';
import { MetaTable } from '../MetaTable';
import type { CssVariablesTableProps } from './CssVariablesTable.contract';

export const CssVariablesTable = ({ variables, showColorSwatch }: ReactProps<CssVariablesTableProps>) => (
  <MetaTable
    caption="List of CSS variables with their descriptions and values."
    items={Array.isArray(variables) ? variables : Object.values(variables)}
    getKey={(variable) => variable.property}
    colorSwatch={showColorSwatch ? (variable) => `var(${variable.property})` : undefined}
    columns={[
      { label: 'CSS variable', cell: (variable) => <Code variant="nowrap">{variable.property}</Code> },
      {
        label: 'Description',
        cell: (variable) => <InlineMarkdown>{variable.description}</InlineMarkdown>,
        multiline: true,
      },
      { label: 'Value', cell: (variable) => <Code variant="value">{variable.value}</Code>, multiline: true },
    ]}
  />
);
