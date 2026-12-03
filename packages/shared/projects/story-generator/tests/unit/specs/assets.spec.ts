import { afterEach, describe, expect, it, vi } from 'vitest';
import { getExampleAssetsPath, resolveExampleAsset } from '../../../src/assets';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('resolveExampleAsset', () => {
  it('resolves the media of an example below the base path of the Storefront', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', 'pr-4777');

    expect(getExampleAssetsPath()).toBe('/pr-4777/assets');
    expect(resolveExampleAsset('assets/lights.jpg')).toBe('/pr-4777/assets/lights.jpg');
    expect(resolveExampleAsset('assets/963.webp 1x, assets/963@2x.webp 2x')).toBe(
      '/pr-4777/assets/963.webp 1x, /pr-4777/assets/963@2x.webp 2x'
    );
  });

  it('resolves them from the root without a base path', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '');

    expect(resolveExampleAsset('assets/lights.jpg')).toBe('/assets/lights.jpg');
  });

  it('leaves anything else as it is', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', 'pr-4777');

    expect(resolveExampleAsset('https://example.com/assets/x.jpg')).toBe('https://example.com/assets/x.jpg');
    expect(resolveExampleAsset('Some label')).toBe('Some label');
    expect(resolveExampleAsset('my-assets/x.jpg')).toBe('my-assets/x.jpg');
  });
});
