import type { Page } from '@porsche-design-system/docs-components/markdown';
import { describe, expect, it } from 'vitest';
import { markdownLinks } from '@/utils/markdownMap';

const page = (route: string, kind: Page['kind']): Page => ({
  route,
  file: `${route}/page.mdx`,
  metadata: {},
  kind,
  frameworks: kind === 'specific' ? ['react'] : ['vanilla-js', 'angular', 'react', 'vue'],
  trees: {},
  place: {
    category: { route: 'components', title: 'Components' },
    sitemapPage: { route: 'components/button', title: 'Button' },
  },
});

const CONFIGURATOR = page('components/button/configurator', 'switchable');
const USAGE = page('components/button/usage', 'independent');
const landings = new Map([
  ['components', CONFIGURATOR],
  ['components/button', CONFIGURATOR],
]);
const resolve = markdownLinks('https://designsystem.porsche.com/v4', (route) => landings.get(route));
const source = { page: USAGE };

describe('markdownLinks', () => {
  it('links a page with Markdown at its file', () => {
    expect(resolve({ kind: 'page', route: USAGE.route, hash: '#do', page: USAGE }, source)).toBe('#do');
    expect(resolve({ kind: 'page', route: CONFIGURATOR.route, hash: '', page: CONFIGURATOR }, source)).toBe(
      'https://designsystem.porsche.com/v4/components/button/configurator.md'
    );
  });

  it('links a route that redirects where it leads, in the framework being written', () => {
    expect(resolve({ kind: 'page', route: 'components/button', hash: '' }, source)).toBe(
      'https://designsystem.porsche.com/v4/components/button/configurator.md'
    );
    expect(resolve({ kind: 'page', route: 'components', hash: '' }, { page: USAGE, framework: 'vue' })).toBe(
      'https://designsystem.porsche.com/v4/components/button/configurator.vue.md'
    );
  });

  it('links a route without Markdown at its HTML page, and a file at its URL', () => {
    expect(resolve({ kind: 'page', route: 'components/button/api', hash: '#slots' }, source)).toBe(
      'https://designsystem.porsche.com/v4/components/button/api/#slots'
    );
    expect(resolve({ kind: 'file', route: 'assets/pds-architecture.png', hash: '' }, source)).toBe(
      'https://designsystem.porsche.com/v4/assets/pds-architecture.png'
    );
  });
});
