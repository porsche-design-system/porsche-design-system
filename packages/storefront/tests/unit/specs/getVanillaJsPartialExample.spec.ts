import { expect, it } from 'vitest';
import {
  getVanillaJsPartialCall,
  getVanillaJsPartialExample,
  getVanillaJsPartialLine,
} from '@/utils/partials/getVanillaJsPartialExample';

it('should return the usage of the partial with the options of its call', () => {
  expect(
    getVanillaJsPartialExample('getLoaderScript', 'body', [{ key: 'prefix', value: ['', 'custom-prefix'] }])
  ).toMatchSnapshot();
});

it('should write the scripts as JSON, with the one call of the partial', () => {
  const usage = getVanillaJsPartialExample('getFontLinks', 'head', [{ key: 'cdn', value: 'cn' }]);
  const scripts = usage.match(/^"scripts": \{\n(?:.*\n)*?\}$/gm) ?? [];

  expect(scripts).toHaveLength(1);
  expect(Object.keys(JSON.parse(`{${scripts[0]}}`).scripts)).toEqual(['prestart', 'replace']);
  expect(JSON.parse(`{${scripts[0]}}`).scripts.replace).toContain('.getFontLinks({ cdn: "cn" })');
  expect(usage).not.toContain('Alternative');
});

it('should hold the line that changes with the options as it returns it on its own', () => {
  const params = [{ key: 'cdn', value: 'cn' }];

  expect(getVanillaJsPartialExample('getFontLinks', 'head', params)).toContain(
    `\n${' '.repeat(2)}${getVanillaJsPartialLine('getFontLinks', params)}\n`
  );
  expect(getVanillaJsPartialLine('getFontLinks', params)).toBe(
    `"replace": "placeholder='<!--PLACEHOLDER_FONT_LINKS-->' && partial=$placeholder$(node -e 'console.log(require(\\"@porsche-design-system/components-js/partials\\").getFontLinks({ cdn: \\"cn\\" }))') && regex=$placeholder'.*' && sed -i '' -E -e \\"s^$regex^$partial^\\" index.html"`
  );
});

it('should return the call as the script holds it, with escaped double quotes', () => {
  const params = [{ key: 'cdn', value: 'cn' }];

  expect(getVanillaJsPartialCall('getFontLinks', params)).toBe('getFontLinks({ cdn: \\"cn\\" })');
  expect(getVanillaJsPartialLine('getFontLinks', params)).toContain(getVanillaJsPartialCall('getFontLinks', params));
});
