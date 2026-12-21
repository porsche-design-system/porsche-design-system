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

export const ComponentApi = ({ api, showTableOfContents = true, showLegend = true }: ReactProps<ComponentApiProps>) => {
  const { propsMeta, eventsMeta, slotsMeta, cssVariablesMeta } = api;
  const requiredParents = getRequiredParents(api);
  const controlledProps = getControlledProps(api);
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
        />
      )}
      {propsMeta && <ApiProps propsMeta={propsMeta} controlledProps={controlledProps} />}
      {eventsMeta && <ApiEvents eventsMeta={eventsMeta} />}
      {slotsMeta && <ApiSlots slotsMeta={slotsMeta} />}
      {cssVariablesMeta && <ApiCssVariables cssVariablesMeta={cssVariablesMeta} />}
      {showLegend && <FlagsLegend flags={getApiFlags([api])} className="my-fluid-lg" />}
    </>
  );
};
