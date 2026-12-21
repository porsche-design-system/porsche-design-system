import type { Framework } from '@porsche-design-system/shared/models';
import type { Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import {
  createSite,
  documentToMarkdown,
  type LinkResolver,
  type Page,
  type PageDocument,
  pageTitle,
  pageToMarkdown,
} from '../../../src/renderer';

const page = (route: string, framework?: Framework, tab?: string): Page => ({
  route,
  file: `${route}/page.mdx`,
  framework,
  metadata: {},
  frameworks: framework ? [framework] : ['vanilla-js', 'angular', 'react', 'vue'],
  differs: false,
  trees: {},
  documents: [],
  place: {
    category: { route: 'developing', title: 'Developing' },
    sitemapPage: { route: 'developing/react', title: 'React' },
    tab,
  },
});

const GETTING_STARTED = page('developing/react/getting-started', 'react', 'Getting Started');

describe('pageTitle', () => {
  it('names a tab after its sitemap page', () => {
    expect(pageTitle(GETTING_STARTED)).toBe('React: Getting Started');
    expect(pageTitle({ ...GETTING_STARTED, place: { ...GETTING_STARTED.place, tab: undefined } })).toBe('React');
  });
});

describe('documents', () => {
  const link = (url: string): Root => ({
    type: 'root',
    children: [{ type: 'paragraph', children: [{ type: 'link', url, children: [{ type: 'text', value: 'Link' }] }] }],
  });
  const code: PageDocument = {
    kind: 'pattern',
    id: 'patterns/header/overlay',
    title: 'Header: Overlay',
    url: '/examples/patterns/header/overlay/index.html',
    tree: {
      type: 'root',
      children: [
        { type: 'heading', depth: 2, children: [{ type: 'text', value: 'index.html' }] },
        ...link('#indexhtml').children,
      ],
    },
  };
  const header: Page = {
    ...page('patterns/header'),
    trees: { react: link('document:pattern/patterns/header/overlay#indexhtml') },
    documents: [code],
  };
  const resolve: LinkResolver = ({ kind, document, hash, route }, source) =>
    kind === 'document'
      ? `https://example.com/${document.id}.md${source.document === document ? '' : hash}`
      : `https://example.com/${route}`;

  it('resolves a link to a document a page brings along through the output, and checks its anchor', () => {
    const site = createSite([header.route], [header]);

    expect(pageToMarkdown(header, 'react', site, resolve)).toBe(
      '[Link](https://example.com/patterns/header/overlay.md#indexhtml)\n'
    );
    expect(() =>
      pageToMarkdown(
        { ...header, trees: { react: link('document:pattern/patterns/header/overlay#mainjs') } },
        'react',
        site,
        resolve
      )
    ).toThrow('document:pattern/patterns/header/overlay#mainjs (no such heading)');
  });

  it('fails for a link to a document no page brings along', () => {
    const site = createSite([header.route], [{ ...header, documents: [] }]);

    expect(() => pageToMarkdown(header, 'react', site, resolve)).toThrow(
      'patterns/header/page.mdx: broken links: document:pattern/patterns/header/overlay#indexhtml (no such document)'
    );
  });

  it('writes a document with its links checked against its own headings and resolved like those of a page', () => {
    const site = createSite([header.route], [header]);

    expect(documentToMarkdown(header, code, site, resolve)).toBe('## index.html\n\n[Link](#indexhtml)\n');
    expect(() => documentToMarkdown(header, { ...code, tree: link('/patterns/footer') }, site, resolve)).toThrow(
      'patterns/header/page.mdx: document "pattern/patterns/header/overlay": broken links: /patterns/footer (no such route)'
    );
  });

  it('fails for a document two pages bring along', () => {
    expect(() =>
      createSite([], [header, { ...header, route: 'patterns/footer', file: 'patterns/footer/page.mdx' }])
    ).toThrow(
      'patterns/footer/page.mdx: the document "pattern/patterns/header/overlay" is brought along by two pages.'
    );
  });
});
