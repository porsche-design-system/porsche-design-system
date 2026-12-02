import type { ScssMixinsTable as ScssMixinsTableContract } from '@porsche-design-system/docs-components/reference/ScssMixinsTable';
import type { ScssMixin } from '@porsche-design-system/scss';
import type { ReactComponentOf } from '@/models/docsComponents';
import { Code } from '../../content/Code/Code';
import { InlineMarkdown } from '../InlineMarkdown';
import { MetaTable } from '../MetaTable';

export const ScssMixinsTable: ReactComponentOf<typeof ScssMixinsTableContract> = ({ mixins }) => (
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
