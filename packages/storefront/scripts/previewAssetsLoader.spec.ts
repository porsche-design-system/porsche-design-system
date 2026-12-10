/** biome-ignore-all lint/suspicious/noTemplateCurlyInString: the previews have template literals */
import { describe, expect, it } from 'vitest';
import previewAssetsLoader, { insertBasePath } from './previewAssetsLoader.cjs';

describe('insertBasePath', () => {
  it('inserts the base path into the media of a preview: strings, templates and the candidates of a srcSet', () => {
    const preview = [
      `const cars = [{ imageUrl: '/assets/718.png' }, { imageUrl: "/assets/911.png" }];`,
      'const src = (model: string) => `/assets/${model}.png`;',
      `const Example = () => <img src="/assets/963.webp" srcSet="/assets/963.webp 1x, /assets/963@2x.webp 2x" alt="" />;`,
    ].join('\n');

    expect(insertBasePath(preview, 'pr-4777')).toBe(
      [
        `const cars = [{ imageUrl: '/pr-4777/assets/718.png' }, { imageUrl: "/pr-4777/assets/911.png" }];`,
        'const src = (model: string) => `/pr-4777/assets/${model}.png`;',
        `const Example = () => <img src="/pr-4777/assets/963.webp" srcSet="/pr-4777/assets/963.webp 1x, /pr-4777/assets/963@2x.webp 2x" alt="" />;`,
      ].join('\n')
    );
  });

  it('leaves a preview as it is without a base path, and URLs that only contain /assets/', () => {
    const preview = `<img src="/assets/963.webp" alt="" /><a href="https://example.com/assets/963.webp">963</a>`;

    expect(insertBasePath(preview, '')).toBe(preview);
    expect(insertBasePath(preview, 'pr-4777')).toBe(
      `<img src="/pr-4777/assets/963.webp" alt="" /><a href="https://example.com/assets/963.webp">963</a>`
    );
  });
});

describe('previewAssetsLoader', () => {
  it('inserts the base path of its options', () => {
    const loader = { getOptions: () => ({ basePath: 'pr-4777' }) };

    expect(previewAssetsLoader.call(loader, `'/assets/718.png'`)).toBe(`'/pr-4777/assets/718.png'`);
  });
});
