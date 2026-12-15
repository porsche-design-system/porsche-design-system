import { escapeCell, markdownTable } from '@skills/shared/markdown';
import { describe, expect, it } from 'vitest';

describe('markdownTable', () => {
  it('emits a header, a separator row, and one row per data entry', () => {
    expect(markdownTable(['Name', 'Type'], [['open', 'boolean']])).toBe(
      ['| Name | Type |', '| --- | --- |', '| open | boolean |'].join('\n')
    );
  });

  it('emits just the header and separator when there are no rows', () => {
    expect(markdownTable(['A', 'B'], [])).toBe(['| A | B |', '| --- | --- |'].join('\n'));
  });
});

describe('escapeCell', () => {
  it('escapes pipes and collapses whitespace', () => {
    expect(escapeCell('a |  b\nc')).toBe('a \\| b c');
  });

  it('escapes backslashes before pipes so an escaped pipe is not misread as a delimiter', () => {
    expect(escapeCell('a \\| b')).toBe('a \\\\\\| b');
    expect(escapeCell('trailing \\')).toBe('trailing \\\\');
  });
});
