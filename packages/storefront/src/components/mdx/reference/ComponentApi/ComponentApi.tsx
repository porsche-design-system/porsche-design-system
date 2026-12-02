import type { ComponentMeta } from '@porsche-design-system/component-meta';
import type { ComponentApi as ComponentApiContract } from '@porsche-design-system/docs-components/reference/ComponentApi';
import type { ReactComponentOf } from '@/models/docsComponents';
import { TableOfContents } from '../../structure/TableOfContents/TableOfContents';
import { ApiCssVariables } from './ApiCssVariables';
import { ApiEvents } from './ApiEvents';
import { ApiProps } from './ApiProps';
import { ApiSlots } from './ApiSlots';

export const ComponentApi: ReactComponentOf<typeof ComponentApiContract> = ({
  api: { propsMeta, eventsMeta, slotsMeta, cssVariablesMeta },
  showTableOfContents = true,
}) => (
  <>
    {showTableOfContents && (
      <TableOfContents
        headings={[
          ...(propsMeta ? ['Properties'] : []),
          ...(eventsMeta ? ['Events'] : []),
          ...(slotsMeta ? ['Slots'] : []),
          ...(cssVariablesMeta ? ['CSS Variables'] : []),
        ]}
      />
    )}
    {propsMeta && <ApiProps propsMeta={propsMeta} />}
    {eventsMeta && <ApiEvents eventsMeta={eventsMeta} />}
    {slotsMeta && <ApiSlots slotsMeta={slotsMeta} />}
    {cssVariablesMeta && <ApiCssVariables cssVariablesMeta={cssVariablesMeta} />}
  </>
);
