import type { PropMeta } from '@porsche-design-system/component-meta';
import { describe, expect, it } from 'vitest';
import { isDeprecatedValue, isOfferedValue } from '@/components/mdx/playground/Configurator/configuratorUtils';

// as component-meta has them, where `null` stands for the prop that is not set
const withDeprecatedDefault = {
  type: 'CarouselControlsBackground',
  defaultValue: null,
  allowedValues: [null, 'canvas', 'surface'],
  deprecatedValues: [null],
} as unknown as PropMeta;
const withDeprecatedValues: PropMeta = {
  type: 'HeadingSize',
  defaultValue: '2xl',
  allowedValues: ['sm', '2xl', 'small'],
  deprecatedValues: ['small'],
};
const withDeprecatedNamedDefault: PropMeta = {
  type: 'CarouselControlsLayout',
  defaultValue: 'header',
  allowedValues: ['bar', 'rail', 'edges', 'header'],
  deprecatedValues: ['header'],
};
const withoutDeprecatedValues: PropMeta = { type: 'HeadingTag', defaultValue: null, allowedValues: ['h1', 'h2'] };

describe('isDeprecatedValue()', () => {
  it('should tell a deprecated value from a current one', () => {
    expect(isDeprecatedValue(withDeprecatedValues, 'small')).toBe(true);
    expect(isDeprecatedValue(withDeprecatedValues, 'sm')).toBe(false);
    expect(isDeprecatedValue(withoutDeprecatedValues, 'h1')).toBe(false);
  });

  it('should take null and undefined for the prop that is not set', () => {
    expect(isDeprecatedValue(withDeprecatedDefault, null)).toBe(true);
    expect(isDeprecatedValue(withDeprecatedDefault, undefined)).toBe(true);
    expect(isDeprecatedValue(withDeprecatedDefault, 'canvas')).toBe(false);
    expect(isDeprecatedValue(withoutDeprecatedValues, null)).toBe(false);
  });
});

describe('isOfferedValue()', () => {
  it('should offer every current value', () => {
    expect(isOfferedValue(withDeprecatedValues, 'sm')).toBe(true);
    expect(isOfferedValue(withDeprecatedValues, '2xl')).toBe(true);
    expect(isOfferedValue(withoutDeprecatedValues, null)).toBe(true);
  });

  it('should not offer a deprecated value', () => {
    expect(isOfferedValue(withDeprecatedValues, 'small')).toBe(false);
  });

  it('should offer a deprecated value that is the default', () => {
    expect(isOfferedValue(withDeprecatedDefault, null)).toBe(true);
    expect(isOfferedValue(withDeprecatedDefault, 'canvas')).toBe(true);
    expect(isOfferedValue(withDeprecatedNamedDefault, 'header')).toBe(true);
    expect(isOfferedValue(withDeprecatedNamedDefault, 'bar')).toBe(true);
  });
});
