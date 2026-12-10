import type { ComponentMeta } from '@porsche-design-system/component-meta';
import type { ComponentApi as ComponentApiContract } from '@porsche-design-system/docs-components/reference/ComponentApi';
import { getHeadingAnchorId } from '@/links';
import type { ReactComponentOf } from '@/models/docsComponents';
import { TableOfContents } from '../../structure/TableOfContents/TableOfContents';
import { ApiCssVariables } from './ApiCssVariables';
import { ApiEvents } from './ApiEvents';
import { ApiProps } from './ApiProps';
import { ApiSlots } from './ApiSlots';

export const ComponentApi: ReactComponentOf<typeof ComponentApiContract> = ({
  api: { propsMeta, eventsMeta, slotsMeta, cssVariablesMeta },
  showTableOfContents = true,
  headingIdPrefix,
}) => {
  const headingId = (heading: string) => headingIdPrefix && `${headingIdPrefix}-${getHeadingAnchorId(heading)}`;

  return (
    <>
      {showTableOfContents && (
        <TableOfContents
          headings={[
            ...(propsMeta ? ['Properties'] : []),
            ...(eventsMeta ? ['Events'] : []),
            ...(slotsMeta ? ['Slots'] : []),
            ...(cssVariablesMeta ? ['CSS Variables'] : []),
          ]}
          headingIdPrefix={headingIdPrefix}
        />
      )}
      {propsMeta && <ApiProps propsMeta={propsMeta} headingId={headingId('Properties')} />}
      {eventsMeta && <ApiEvents eventsMeta={eventsMeta} headingId={headingId('Events')} />}
      {slotsMeta && <ApiSlots slotsMeta={slotsMeta} headingId={headingId('Slots')} />}
      {cssVariablesMeta && (
        <ApiCssVariables cssVariablesMeta={cssVariablesMeta} headingId={headingId('CSS Variables')} />
      )}
    </>
  );
};
