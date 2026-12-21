import type { ComponentMeta } from '@porsche-design-system/component-meta';
import { type FlagKey, getFlagKeys } from '@/utils/getFlags';
import { getControlledProps } from './ComponentApi.contract';

/**
 * The flags the tables of these APIs show, for a legend that explains only the icons a reader sees: those of a prop,
 * event, slot or CSS variable, and the one next to a deprecated value in the type of a prop.
 */
export const getApiFlags = (apis: readonly ComponentMeta[]): FlagKey[] =>
  getFlagKeys(
    apis.flatMap((api) => [
      ...[api.propsMeta, api.eventsMeta, api.slotsMeta, api.cssVariablesMeta].flatMap((meta) =>
        Object.values(meta ?? {})
      ),
      { isControlled: Object.keys(getControlledProps(api)).length > 0 },
      { isDeprecated: Object.values(api.propsMeta ?? {}).some((prop) => (prop.deprecatedValues ?? []).length > 0) },
    ])
  );
