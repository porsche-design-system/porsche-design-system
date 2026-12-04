import { expect, it } from 'vitest';
import { getVuePartialExample } from '../../../src/components/reference/PartialDocs/getVuePartialExample';

it('should return correct partial markup for getVanillaJsPartialExample', () => {
  const partialCalls = [
    {
      params: [],
    },
    {
      comment: 'Alternative: With custom prefix to match your prefixed components',
      params: [
        {
          key: 'prefix',
          value: 'custom-prefix',
        },
      ],
    },
    {
      comment: 'Alternative: With multiple prefixes to match prefixed components coming from micro frontends',
      params: [
        {
          key: 'prefix',
          value: ['', 'custom-prefix', 'another-prefix'],
        },
      ],
    },
  ];
  const partialExample = getVuePartialExample('getFontLinks', 'head', partialCalls);
  expect(partialExample).toMatchSnapshot();
});
