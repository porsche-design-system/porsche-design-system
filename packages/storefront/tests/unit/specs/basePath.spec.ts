import { afterEach, describe, expect, it, vi } from 'vitest';
import { getRouteHref } from '@/links';
import { withBasePath } from '@/utils/getBasePath';
import { getStorefrontUrl } from '@/utils/storefrontUrl';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('withBasePath', () => {
  it('puts the base path in front of a path from the root', () => {
    expect(withBasePath('/assets/x.png', 'pr-4777')).toBe('/pr-4777/assets/x.png');
    expect(withBasePath('/assets/x.png', '')).toBe('/assets/x.png');
  });
});

describe('getRouteHref', () => {
  it('links a route with the trailing slash, keeping its anchor', () => {
    expect(getRouteHref('/components/introduction')).toBe('/components/introduction/');
    expect(getRouteHref('/must-know/accessibility/introduction#testing')).toBe(
      '/must-know/accessibility/introduction/#testing'
    );
    expect(getRouteHref('/')).toBe('/');
  });

  it('includes the base path when set', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', 'pr-4777');
    expect(getRouteHref('/components/introduction')).toBe('/pr-4777/components/introduction/');
    expect(getRouteHref('/')).toBe('/pr-4777/');
  });
});

describe('getStorefrontUrl', () => {
  it('builds an absolute URL below the deployment base path', () => {
    expect(getStorefrontUrl('/assets/og-image.png', 'pr-4777')).toBe(
      'https://designsystem.porsche.com/pr-4777/assets/og-image.png'
    );
    expect(getStorefrontUrl('/assets/og-image.png', '')).toBe('https://designsystem.porsche.com/assets/og-image.png');
    expect(getStorefrontUrl('', 'pr-4777')).toBe('https://designsystem.porsche.com/pr-4777');
    expect(getStorefrontUrl('', '')).toBe('https://designsystem.porsche.com');
  });
});
