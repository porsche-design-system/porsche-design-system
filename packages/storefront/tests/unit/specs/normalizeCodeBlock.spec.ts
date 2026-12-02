import { describe, expect, it } from 'vitest';
import { normalizeCodeBlock } from '@/utils/normalizeCodeBlock';

describe('normalizeCodeBlock', () => {
  it('normalizes outer blank lines and common indentation', () => {
    expect(
      normalizeCodeBlock(`
        first
          second

        third
      `)
    ).toBe('first\n  second\n\nthird');
  });

  it('normalizes line endings and empty input', () => {
    expect(normalizeCodeBlock('\r\n  first\r\n  second\r\n')).toBe('first\nsecond');
    expect(normalizeCodeBlock(' \n\t')).toBe('');
  });
});
