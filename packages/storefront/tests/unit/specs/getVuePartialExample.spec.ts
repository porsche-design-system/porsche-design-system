import { expect, it } from 'vitest';
import { getVuePartialExample, getVuePartialLine } from '@/utils/partials/getVuePartialExample';

it('should return the usage of the partial with the options of its call', () => {
  expect(
    getVuePartialExample('getLoaderScript', 'body', [{ key: 'prefix', value: ['', 'custom-prefix'] }])
  ).toMatchSnapshot();
});

it('should call the partial without options once', () => {
  const usage = getVuePartialExample('getFontLinks', 'head', []);

  expect(usage.split('getFontLinks()')).toHaveLength(2);
  expect(usage).not.toContain('Alternative');
});

it('should hold the line that changes with the options as it returns it on its own', () => {
  const params = [{ key: 'cdn', value: 'cn' }];

  expect(getVuePartialExample('getFontLinks', 'head', params)).toContain(
    `\n${' '.repeat(10)}${getVuePartialLine('getFontLinks', params)}\n`
  );
  expect(getVuePartialLine('getFontLinks', params)).toBe(
    "fontLinks: require('@porsche-design-system/components-vue/partials').getFontLinks({ cdn: 'cn' }),"
  );
});
