import type { ComponentMeta } from '@porsche-design-system/component-meta';
import { getHeadingAnchorId } from '@/links';
import { TableOfContents } from '../../structure/TableOfContents/TableOfContents';
import { ApiCssVariables } from './ApiCssVariables';
import { ApiEvents } from './ApiEvents';
import { ApiProps } from './ApiProps';
import { ApiSlots } from './ApiSlots';

type ComponentApiProps = {
  api: ComponentMeta;
  showTableOfContents?: boolean;
  /** Set on every component after the first on one page, so its headings do not repeat the first one's ids. */
  headingIdPrefix?: string;
};

export const ComponentApi = ({
  api: { propsMeta, eventsMeta, slotsMeta, cssVariablesMeta },
  showTableOfContents = true,
  headingIdPrefix,
}: ComponentApiProps) => {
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
