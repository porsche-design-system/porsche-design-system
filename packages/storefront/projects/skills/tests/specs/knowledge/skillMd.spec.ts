import { ACTIVATION_DESCRIPTION } from '@skills/knowledge/skillMd';
import { describe, expect, it } from 'vitest';

describe('ACTIVATION_DESCRIPTION', () => {
  it('stays on one frontmatter-safe line within the 1024 characters a description may have', () => {
    expect(ACTIVATION_DESCRIPTION).not.toMatch(/\n|: /);
    expect(ACTIVATION_DESCRIPTION.length).toBeLessThanOrEqual(1024);
  });
});
