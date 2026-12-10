import type { TailwindVariablesTable as TailwindVariablesTableContract } from '@porsche-design-system/docs-components/reference/TailwindVariablesTable';
import type { TailwindThemeVariable } from '@porsche-design-system/tailwindcss';
import { Fragment } from 'react';
import type { ReactComponentOf } from '@/models/docsComponents';
import { Code } from '../../content/Code/Code';
import { InlineMarkdown } from '../InlineMarkdown';
import { MetaTable } from '../MetaTable';

export const TailwindVariablesTable: ReactComponentOf<typeof TailwindVariablesTableContract> = ({
  variables,
  showColorSwatch,
}) => (
  <MetaTable
    caption="List of Tailwind CSS variables with their classes, descriptions and values."
    items={Array.isArray(variables) ? variables : Object.values(variables)}
    getKey={(variable) => variable.property}
    colorSwatch={showColorSwatch ? (variable) => `var(${variable.property})` : undefined}
    columns={[
      { label: 'Tailwind CSS variable', cell: (variable) => <Code variant="nowrap">{variable.property}</Code> },
      {
        label: 'Tailwind CSS class',
        cell: (variable) =>
          variable.classes?.map((className, i) => (
            <Fragment key={className}>
              {i > 0 && ' '}
              <Code variant="nowrap">{className}</Code>
            </Fragment>
          )),
      },
      {
        label: 'Description',
        cell: (variable) => <InlineMarkdown>{variable.description}</InlineMarkdown>,
        multiline: true,
      },
      { label: 'Value', cell: (variable) => <Code variant="value">{String(variable.value)}</Code>, multiline: true },
    ]}
  />
);
