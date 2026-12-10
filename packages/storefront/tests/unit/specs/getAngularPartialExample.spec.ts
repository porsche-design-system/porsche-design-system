import { expect, it } from 'vitest';
import { getAngularPartialExample, getAngularPartialLine } from '@/utils/partials/getAngularPartialExample';

it('should return the usage of the partial with the options of its call', () => {
  expect(
    getAngularPartialExample('getLoaderScript', 'body', [{ key: 'prefix', value: ['', 'custom-prefix'] }])
  ).toMatchSnapshot();
});

it('should call the partial without options once', () => {
  const usage = getAngularPartialExample('getFontLinks', 'head', []);

  expect(usage.split('getFontLinks()')).toHaveLength(2);
  expect(usage).not.toContain('Alternative');
});

it('should hold the line that changes with the options as it returns it on its own', () => {
  const params = [{ key: 'cdn', value: 'cn' }];

  expect(getAngularPartialExample('getFontLinks', 'head', params)).toContain(
    `\n${' '.repeat(2)}${getAngularPartialLine('getFontLinks', params)}\n`
  );
  expect(getAngularPartialLine('getFontLinks', params)).toBe("const partialContent = getFontLinks({ cdn: 'cn' });");
});
