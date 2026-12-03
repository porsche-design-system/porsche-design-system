/** biome-ignore-all lint/suspicious/noTemplateCurlyInString: the generated code of the previews has template literals */
import { describe, expect, it } from 'vitest';
import { sourceFiles, toFrameworkMarkup, toPreview } from '../../../lib/sources';

describe('sourceFiles()', () => {
  it('names the file of every example app by its convention', () => {
    expect(sourceFiles('select-example-dynamic')).toEqual({
      'vanilla-js': 'select-example-dynamic.html',
      angular: 'select-example-dynamic.component.ts',
      react: 'SelectExampleDynamic.tsx',
      vue: 'SelectExampleDynamic.vue',
    });
  });

  it('takes the files a meta names', () => {
    const files = {
      'vanilla-js': 'ag-grid-example-community.html',
      angular: 'ag-grid-example-community.component.ts',
      react: 'AGGridExampleCommunity.tsx',
      vue: 'AGGridExampleCommunity.vue',
    };
    expect(sourceFiles(files)).toBe(files);
  });
});

describe('toFrameworkMarkup()', () => {
  const markup = toFrameworkMarkup({
    'vanilla-js': '\n<img src="http://localhost:3002/image.png" />\n',
    angular: `@Component({\n  selector: 'page-select-example',\n})\nexport class SelectExampleComponent {\n}`,
    react: `import { PSelect } from '@porsche-design-system/components-react';\nexport const SelectExample = () => null;`,
    vue: '<template><PSelect /></template>',
  });

  it('trims the sources and serves assets from the Storefront', () => {
    expect(markup['vanilla-js']).toBe('<img src="assets/image.png" />');
    expect(markup.vue).toBe('<template><PSelect /></template>');
  });

  it('names the React component Example and imports React', () => {
    expect(markup.react).toBe(
      `import React from 'react';\nimport { PSelect } from '@porsche-design-system/components-react';\nexport const Example = () => null;`
    );
  });

  it('names the Angular component ExampleComponent with the selector of the StackBlitz app', () => {
    expect(markup.angular).toBe(
      `@Component({\n  selector: 'porsche-design-system-app',\n})\nexport class ExampleComponent {\n}`
    );
  });
});

describe('toPreview()', () => {
  it('is a client module whose default export is the example, rendered with the server-renderable components', () => {
    expect(
      toPreview(
        `import { PSelect } from '@porsche-design-system/components-react';\n\nexport const SelectExample = () => <PSelect />;\n`
      )
    ).toBe(
      `'use client';\nimport { PSelect } from '@porsche-design-system/components-react/ssr';\n\nconst Example = () => <PSelect />;\n\nexport default Example;\n`
    );
  });

  it('serves the media of the example below the base path of the Storefront, in attributes, strings and templates', () => {
    const preview = toPreview(
      [
        `const cars = [{ imageUrl: 'http://localhost:3002/718.png' }, { imageUrl: "http://localhost:3002/911.png" }];`,
        'const src = (model: string) => `http://localhost:3002/${model}.png`;',
        `export const ImageExample = () => <img src="http://localhost:3002/963.webp" srcSet="http://localhost:3002/963@2x.webp 2x" alt="" />;`,
      ].join('\n')
    );

    expect(preview).toBe(
      [
        `'use client';`,
        `import { getExampleAssetsPath } from '@porsche-design-system/story-generator/assets';`,
        'const cars = [{ imageUrl: `${getExampleAssetsPath()}/718.png` }, { imageUrl: `${getExampleAssetsPath()}/911.png` }];',
        'const src = (model: string) => `${getExampleAssetsPath()}/${model}.png`;',
        'const Example = () => <img src={`${getExampleAssetsPath()}/963.webp`} srcSet={`${getExampleAssetsPath()}/963@2x.webp 2x`} alt="" />;',
        '',
        'export default Example;',
        '',
      ].join('\n')
    );
  });
});
