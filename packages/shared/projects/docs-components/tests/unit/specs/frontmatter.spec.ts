import { describe, expect, it } from 'vitest';
import { frontmatter } from '../../../src/renderer/frontmatter';

describe('frontmatter', () => {
  it('writes the fields with a value in their order, followed by a blank line', () => {
    expect(
      frontmatter({
        title: 'React',
        description: undefined,
        url: 'https://designsystem.porsche.com/v4/developing/react/',
        version: '4.12.0-rc.0',
      })
    ).toBe(
      '---\ntitle: React\nurl: https://designsystem.porsche.com/v4/developing/react/\nversion: 4.12.0-rc.0\n---\n\n'
    );
  });

  it('keeps descriptions with commas and apostrophes unquoted', () => {
    expect(frontmatter({ description: "Set up, check and update a project's setup." })).toBe(
      "---\ndescription: Set up, check and update a project's setup.\n---\n\n"
    );
  });

  it.each([
    ['React: Getting Started', "'React: Getting Started'"],
    ["Don't: #1", "'Don''t: #1'"],
    ['Colors #primary', "'Colors #primary'"],
    ['`code` first', "'`code` first'"],
    ['4.12', "'4.12'"],
    ['true', "'true'"],
    ['', "''"],
  ])('quotes %j, which YAML would misread', (value, expected) => {
    expect(frontmatter({ title: value })).toBe(`---\ntitle: ${expected}\n---\n\n`);
  });

  it('fails for a value of more than one line', () => {
    expect(() => frontmatter({ description: 'One\nTwo' })).toThrow(
      'Frontmatter field "description" must be a single line'
    );
  });
});
