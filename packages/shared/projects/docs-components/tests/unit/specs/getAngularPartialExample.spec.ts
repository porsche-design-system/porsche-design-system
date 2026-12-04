import { expect, it } from 'vitest';
import { getAngularPartialExample } from '../../../src/components/reference/PartialDocs/getAngularPartialExample';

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
  const partialExample = getAngularPartialExample('getFontLinks', 'head', partialCalls);
  expect(partialExample).toMatchSnapshot();
});
