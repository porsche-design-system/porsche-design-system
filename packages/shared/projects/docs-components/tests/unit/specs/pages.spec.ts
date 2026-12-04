import type { Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import { createPage, createSite, type Page, pageTitle, pageToMarkdown } from '../../../src/renderer';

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

describe('createPage', () => {
  const link = (url: string): Root => ({
    type: 'root',
    children: [{ type: 'paragraph', children: [{ type: 'link', url, children: [{ type: 'text', value: 'React' }] }] }],
  });
  const source = {
    route: 'examples/patterns/header/overlay',
    file: 'patterns/header/overlay',
    place: GETTING_STARTED.place,
  };
  const site = createSite(['developing/react'], [], { files: ['assets/x.png'] });

  it('makes a page from a tree, the same for every framework', () => {
    const page = createPage(source, { title: 'Overlay' }, link('/developing/react'));

    expect(page).toMatchObject({ ...source, metadata: { title: 'Overlay' }, kind: 'independent' });
    expect(page.frameworks).toEqual(['vanilla-js', 'angular', 'react', 'vue']);
    expect(page.trees.vue).toBe(page.trees.react);
  });

  it('has its links resolved and checked like those of any page', () => {
    const resolve = ({ route }: { route: string }) => `https://example.com/${route}.md`;

    expect(pageToMarkdown(createPage(source, {}, link('/developing/react')), undefined, site, resolve)).toBe(
      '[React](https://example.com/developing/react.md)\n'
    );
    expect(() => pageToMarkdown(createPage(source, {}, link('/developing/vue')), undefined, site, resolve)).toThrow(
      'patterns/header/overlay: broken links: /developing/vue (no such route)'
    );
  });
});
