import type { ComponentMeta } from '@porsche-design-system/component-meta';
import { describe, expect, it } from 'vitest';
import { getApiFlags } from '../../../projects/docs-components/src/components/reference/ComponentApi/apiFlags';

const api = (meta: object): ComponentMeta => meta as ComponentMeta;

describe('getApiFlags', () => {
  it('names the flags of the props, events, slots and CSS variables, in the order of the legend', () => {
    expect(
      getApiFlags([
        api({
          propsMeta: { size: { isBreakpointCustomizable: true } },
          slotsMeta: { heading: { isDeprecated: true } },
        }),
        api({ cssVariablesMeta: { '--p-x': { isExperimental: true } } }),
      ])
    ).toEqual(['isDeprecated', 'isBreakpointCustomizable', 'isExperimental']);
  });

  it('names the flag of a deprecated value, which the type of its prop shows, for an API with no other flag', () => {
    expect(getApiFlags([api({ propsMeta: { locale: { deprecatedValues: ['en_US'] } } })])).toEqual(['isDeprecated']);
  });

  it('names no flag for an API that shows none', () => {
    expect(getApiFlags([api({ propsMeta: { name: { deprecatedValues: [] } }, eventsMeta: {} })])).toEqual([]);
  });
});
