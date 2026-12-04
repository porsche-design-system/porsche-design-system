import { describe, expect, it } from 'vitest';
import { type Frontmatter, frontmatter } from '../../../src/renderer/frontmatter';

const URL = 'https://designsystem.porsche.com/v4/developing/react/';
const required: Frontmatter = { title: 'React', url: URL, version: '4.12.0-rc.0' };

/** The block of the required fields, with `lines` in place of the title. */
const block = (...lines: string[]): string => `---\n${lines.join('\n')}\nurl: ${URL}\nversion: 4.12.0-rc.0\n---\n\n`;

describe('frontmatter', () => {
  it('writes the fields with a value, followed by a blank line', () => {
    expect(frontmatter({ ...required, description: undefined })).toBe(block('title: React'));
  });

  it('writes the fields in a fixed order, whatever order they are passed in', () => {
    expect(
      frontmatter({ framework: 'react', version: '4.12.0-rc.0', url: URL, description: 'Guide.', title: 'React' })
    ).toBe(`---\ntitle: React\ndescription: Guide.\nurl: ${URL}\nversion: 4.12.0-rc.0\nframework: react\n---\n\n`);
  });

  it('keeps descriptions with commas and apostrophes unquoted', () => {
    expect(frontmatter({ ...required, description: "Set up, check and update a project's setup." })).toBe(
      block('title: React', "description: Set up, check and update a project's setup.")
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
    expect(frontmatter({ ...required, title: value })).toBe(block(`title: ${expected}`));
  });

  it('fails for a value of more than one line', () => {
    expect(() => frontmatter({ ...required, description: 'One\nTwo' })).toThrow(
      'Frontmatter field "description" must be a single line'
    );
  });
});
