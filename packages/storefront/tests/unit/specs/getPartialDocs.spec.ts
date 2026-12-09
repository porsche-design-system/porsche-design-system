import { describe, expect, it } from 'vitest';
import { getAngularPartialExample } from '@/utils/partials/getAngularPartialExample';
import { getPartialDocs } from '@/utils/partials/getPartialDocs';

const CDN = [{ key: 'cdn', value: 'cn' }];
const CALLS = [{ params: [] }, { comment: 'Force using China CDN', params: CDN }];

describe('getPartialDocs', () => {
  const { name, usage, alternatives, partialCalls } = getPartialDocs('getFontLinks', 'head', CALLS);

  it('returns the usage of the first call for every framework and Next.js, and the calls as they are', () => {
    expect(name).toBe('getFontLinks');
    expect(partialCalls).toBe(CALLS);
    expect(Object.keys(usage)).toEqual(['vanilla-js', 'angular', 'react', 'vue', 'next']);
    expect(usage.angular).toBe(getAngularPartialExample('getFontLinks', 'head', []));
    expect(Object.values(usage).filter((code) => code.includes('cn'))).toEqual([]);
  });

  it('returns each further call as an alternative: its name, its call and the line of the usage that holds it', () => {
    expect(alternatives).toEqual([
      {
        name: 'Force using China CDN',
        call: {
          'vanilla-js': 'getFontLinks({ cdn: \\"cn\\" })',
          angular: "getFontLinks({ cdn: 'cn' })",
          react: "getFontLinks({ cdn: 'cn' })",
          vue: "getFontLinks({ cdn: 'cn' })",
          next: "getFontLinks({ format: 'js', cdn: 'cn' })",
        },
        line: expect.any(Object),
      },
    ]);
  });

  it('writes the line of an alternative as the usage of that call holds it', () => {
    const [{ call, line }] = alternatives;
    const alternativeUsage = getPartialDocs('getFontLinks', 'head', [{ params: CDN }]).usage;

    for (const framework of Object.keys(usage) as (keyof typeof usage)[]) {
      expect(alternativeUsage[framework]).toContain(line[framework]);
      expect(line[framework]).toContain(call[framework]);
    }
  });

  it('fails without a call to show, and for an alternative without a name', () => {
    expect(() => getPartialDocs('getFontLinks', 'head', [])).toThrow('need a call to show as its usage');
    expect(() => getPartialDocs('getFontLinks', 'head', [{ params: [] }, { params: CDN }])).toThrow(
      'an alternative needs a `comment` that names it'
    );
  });
});
