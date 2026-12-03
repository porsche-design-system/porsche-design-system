import { describe, expect, it } from 'vitest';
import { type Page, pageTitle } from '../../../src/renderer';

const page = (route: string, kind: Page['kind'], tab?: string): Page => ({
  route,
  file: `${route}/page.mdx`,
  metadata: {},
  kind,
  frameworks: kind === 'specific' ? ['react'] : ['vanilla-js', 'angular', 'react', 'vue'],
  trees: {},
  place: {
    category: { route: 'developing', title: 'Developing' },
    sitemapPage: { route: 'developing/react', title: 'React' },
    tab,
  },
});

const GETTING_STARTED = page('developing/react/getting-started', 'specific', 'Getting Started');

describe('pageTitle', () => {
  it('names a tab after its sitemap page', () => {
    expect(pageTitle(GETTING_STARTED)).toBe('React: Getting Started');
    expect(pageTitle({ ...GETTING_STARTED, place: { ...GETTING_STARTED.place, tab: undefined } })).toBe('React');
  });
});
