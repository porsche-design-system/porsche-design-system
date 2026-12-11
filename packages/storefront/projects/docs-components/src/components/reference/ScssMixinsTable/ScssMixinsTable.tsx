import type { ScssMixin } from '@porsche-design-system/scss';
import type { ReactProps } from '../../../react';
import { Code } from '../../content/Code/Code';
import { InlineMarkdown } from '../InlineMarkdown';
import { MetaTable } from '../MetaTable';
import type { ScssMixinsTableProps } from './ScssMixinsTable.contract';

export const ScssMixinsTable = ({ mixins }: ReactProps<ScssMixinsTableProps>) => (
  <MetaTable
    caption="List of SCSS mixins with their include signatures and descriptions."
    items={mixins}
    getKey={(mixin) => mixin.name}
    columns={[
      {
        label: 'SCSS mixin',
        cell: (mixin) => <Code variant="nowrap">{`@include ${mixin.name}${mixin.signature ?? ''}`}</Code>,
      },
      { label: 'Description', cell: (mixin) => <InlineMarkdown>{mixin.description}</InlineMarkdown>, multiline: true },
    ]}
  />
);
