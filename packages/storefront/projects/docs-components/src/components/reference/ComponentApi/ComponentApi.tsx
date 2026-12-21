import { getHeadingAnchorId } from '@/links';
import { FlagsLegend } from '@/utils/getFlags';
import type { ReactProps } from '../../../react';
import { P } from '../../elements/Typography';
import { TableOfContents } from '../../structure/TableOfContents/TableOfContents';
import { ApiCssVariables } from './ApiCssVariables';
import { ApiEvents } from './ApiEvents';
import { ApiProps } from './ApiProps';
import { ApiSlots } from './ApiSlots';
import { getApiFlags } from './apiFlags';
import { type ComponentApiProps, getControlledProps, getRequiredParents } from './ComponentApi.contract';

export const ComponentApi = ({
  api,
  showTableOfContents = true,
  showLegend = true,
  headingIdPrefix,
}: ReactProps<ComponentApiProps>) => {
  const { propsMeta, eventsMeta, slotsMeta, cssVariablesMeta } = api;
  const requiredParents = getRequiredParents(api);
  const controlledProps = getControlledProps(api);
  const headingId = (heading: string) => headingIdPrefix && `${headingIdPrefix}-${getHeadingAnchorId(heading)}`;
  return (
    <>
      {requiredParents.length > 0 && (
        <P>
          Only valid inside{' '}
          {requiredParents.map((parent, index) => (
            <span key={parent}>
              {index > 0 && (index === requiredParents.length - 1 ? ' or ' : ', ')}
              <code>{parent}</code>
            </span>
          ))}
          .
        </P>
      )}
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
      {propsMeta && (
        <ApiProps propsMeta={propsMeta} controlledProps={controlledProps} headingId={headingId('Properties')} />
      )}
      {eventsMeta && <ApiEvents eventsMeta={eventsMeta} headingId={headingId('Events')} />}
      {slotsMeta && <ApiSlots slotsMeta={slotsMeta} headingId={headingId('Slots')} />}
      {cssVariablesMeta && (
        <ApiCssVariables cssVariablesMeta={cssVariablesMeta} headingId={headingId('CSS Variables')} />
      )}
      {showLegend && <FlagsLegend flags={getApiFlags([api])} className="my-fluid-lg" />}
    </>
  );
};
