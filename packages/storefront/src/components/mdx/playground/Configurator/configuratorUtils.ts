import type { PropMeta } from '@porsche-design-system/component-meta';

export const isDefaultValue = (propMeta: PropMeta, currentValue: string | boolean | number | undefined) => {
  if (propMeta.type === 'Theme') return false;

  const defaultValue = propMeta.defaultValue;

  if (propMeta.type === 'boolean') {
    // defaultValue can be null which is falsy and equal to default value of false
    return defaultValue ? currentValue === 'true' || currentValue : currentValue === 'false' || !currentValue;
  }

  if (defaultValue === undefined || defaultValue === null) {
    return currentValue === undefined || currentValue === 'false';
  }

  if (typeof defaultValue === 'string') {
    return defaultValue === currentValue;
  }

  if (typeof defaultValue === 'number') {
    return defaultValue === currentValue;
  }
};

/** Whether the value is deprecated. `null` and `undefined` stand for the prop that is not set. */
export const isDeprecatedValue = (propMeta: PropMeta, value: string | number | null | undefined): boolean =>
  !!(propMeta.deprecatedValues as (string | number | null)[] | undefined)?.includes(value ?? null);

/**
 * Whether a select offers the value. A deprecated value is not offered, unless it is the default: the select has to
 * show the state the component is in without the prop, which is marked as deprecated then.
 */
export const isOfferedValue = (propMeta: PropMeta, value: string | number | null): boolean =>
  !isDeprecatedValue(propMeta, value) || !!isDefaultValue(propMeta, value ?? undefined);
