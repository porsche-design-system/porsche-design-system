import { expect, it } from 'vitest';
import { getReactPartialExample, getReactPartialLine } from '@/utils/partials/getReactPartialExample';

it('should return the usage of the partial with the options of its call', () => {
  expect(
    getReactPartialExample('getLoaderScript', 'body', [{ key: 'prefix', value: ['', 'custom-prefix'] }])
  ).toMatchSnapshot();
});

it('should call the partial without options once', () => {
  const usage = getReactPartialExample('getFontLinks', 'head', []);

  expect(usage.split('getFontLinks()')).toHaveLength(2);
  expect(usage).not.toContain('Alternative');
});

it('should hold the line that changes with the options as it returns it on its own', () => {
  const params = [{ key: 'cdn', value: 'cn' }];

  expect(getReactPartialExample('getFontLinks', 'head', params)).toContain(
    `\n${' '.repeat(2)}${getReactPartialLine('getFontLinks', params)}\n`
  );
  expect(getReactPartialLine('getFontLinks', params)).toBe(
    "<%= require('@porsche-design-system/components-react/partials').getFontLinks({ cdn: 'cn' }) %>"
  );
});
