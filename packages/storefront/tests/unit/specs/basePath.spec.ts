import { describe, expect, it } from 'vitest';
import { getRouteHref } from '@/links';
import { withBasePath } from '@/utils/getBasePath';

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
});
