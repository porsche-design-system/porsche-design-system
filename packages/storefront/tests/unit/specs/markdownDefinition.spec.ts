import {
  matchesRoute,
  outputPaths,
  type Page,
  type PageDocument,
} from '@porsche-design-system/docs-components/markdown';
import { describe, expect, it } from 'vitest';
import { htmlLink, markdownOutput } from '@/outputs/markdown';
import { indexEntry, indexSections } from '@/outputs/outputIndex';
import { getSitemapSources } from '@/outputs/sitemapSources';

/**
 * The definition of the Storefront's Markdown (`src/outputs/markdown.ts`), without building it: what it leaves out of
 * the sitemap, where it writes a page and an example, and how its files link. What it resolves to with the pages
 * rendered is the snapshot of `markdownOutput.spec.ts`.
 */

const base = 'https://designsystem.porsche.com/v4';
const definition = markdownOutput(base);
const output = { definition, ...outputPaths(definition) };
const routes = getSitemapSources().pages.map(({ route }) => route);

const page = (route: string, differs = false): Page => ({
  route,
  file: `${route}/page.mdx`,
  metadata: {},
  frameworks: ['vanilla-js', 'angular', 'react', 'vue'],
  differs,
  trees: {},
  documents: [],
  place: {
    category: { route: 'components', title: 'Components' },
    sitemapPage: { route: 'components/button', title: 'Button' },
  },
});

const CONFIGURATOR = page('components/button/configurator', true);
const USAGE = page('components/button/usage');
const OVERLAY: PageDocument = {
  kind: 'pattern',
  id: 'patterns/header/overlay',
  title: 'Header: Overlay',
  url: '/examples/patterns/header/overlay/index.html',
  tree: { type: 'root', children: [] },
};

describe('markdownOutput', () => {
  it('leaves out the Examples tabs of the style packages that hold nothing but previews', () => {
    const excluded = routes.filter((route) => definition.exclude.some((pattern) => matchesRoute(pattern, route)));

    expect(excluded).toHaveLength(31);
    expect(excluded.filter((route) => !route.endsWith('/examples'))).toEqual([]);
    expect(excluded).toEqual(expect.arrayContaining(['scss/border/examples', 'tailwindcss/focus/examples']));
    expect(excluded).not.toEqual(expect.arrayContaining(['scss/grid/examples']));
    expect(excluded).not.toEqual(expect.arrayContaining(['emotion/media-query/examples']));
    expect(excluded).not.toEqual(expect.arrayContaining(['tailwindcss/border/examples']));
    expect(excluded).not.toEqual(expect.arrayContaining(['components/button/examples']));
  });

  it('names only pages of the sitemap as published elsewhere', () => {
    expect(Object.keys(definition.linked)).toEqual(['news/changelog']);
    expect(routes).toEqual(expect.arrayContaining(Object.keys(definition.linked)));
  });

  it('adds the license and the accessibility statement, in a section of their own', () => {
    expect(definition.extra.map(({ route, place }) => [route, place.sitemapPage.title, place.category.title])).toEqual([
      ['license', 'License', 'Optional'],
      ['accessibility-statement', 'Accessibility Statement', 'Optional'],
    ]);
    expect(routes).not.toEqual(expect.arrayContaining(definition.extra.map(({ route }) => route)));
  });

  it('places a page at its route, and its variant for a framework where it differs per framework', () => {
    expect(output.pathOf(USAGE, 'react')).toBe('components/button/usage.md');
    expect(output.pathOf(CONFIGURATOR)).toBe('components/button/configurator.md');
    expect(output.pathOf(CONFIGURATOR, 'vue')).toBe('components/button/configurator.vue.md');
  });

  it('places the code of a pattern or template next to its built page', () => {
    expect(Object.keys(definition.examples)).toEqual(['pattern', 'template']);
    expect(output.examplePathOf(OVERLAY)).toBe('examples/patterns/header/overlay.md');
    expect(output.examplePathOf({ ...OVERLAY, kind: 'template', id: 'templates/landing-page' })).toBe(
      'examples/templates/landing-page.md'
    );
  });

  it('names `llms.txt` as its index', () => {
    expect(definition.index).toEqual({ path: 'llms.txt' });
  });

  it('links a file of the Markdown, the HTML page of a route without Markdown and a file by their URLs', () => {
    expect(definition.links.file('components/button/usage.md')).toBe(`${base}/components/button/usage.md`);
    expect(definition.links.page('components/button/api')).toBe(`${base}/components/button/api/`);
    expect(definition.links.page('')).toBe(`${base}/`);
    expect(definition.links.asset('assets/pds-architecture.png')).toBe(`${base}/assets/pds-architecture.png`);
  });
});

describe('htmlLink', () => {
  it('links the HTML page of a route below the base path', () => {
    expect(htmlLink('/pr-4777', 'partials/introduction')).toBe('/pr-4777/partials/introduction/');
    expect(htmlLink('', '')).toBe('/');
  });
});

describe('indexEntry', () => {
  const withTab = (route: string, differs: boolean, tab: string, description?: string): Page => ({
    ...page(route, differs),
    metadata: { description },
    place: { ...page(route).place, tab },
  });
  const BUTTON = { route: 'components/button', title: 'Button' };
  const CHANGELOG = { route: 'news/changelog', title: 'Changelog' };

  const TABS = [
    withTab('components/button/configurator', true, 'Configurator', 'Explore the Button component.'),
    withTab('components/button/usage', false, 'Usage'),
  ];

  it('links the first tab and names the tabs, marking those that differ per framework', () => {
    expect(indexEntry(output, { sitemapPage: BUTTON, pages: TABS })).toBe(
      `- [Button](${base}/components/button/configurator.md): Explore the Button component. ` +
        'Tabs: `configurator` (per framework), `usage`.'
    );
  });

  it('links every tab where an agent may only open what it is linked', () => {
    expect(indexEntry(output, { sitemapPage: BUTTON, pages: TABS }, { linkTabs: true })).toBe(
      `- [Button](${base}/components/button/configurator.md): Explore the Button component. ` +
        `Tabs: [configurator](${base}/components/button/configurator.md) (per framework), ` +
        `[usage](${base}/components/button/usage.md).`
    );
  });

  it('leaves the description out where it is told to', () => {
    expect(indexEntry(output, { sitemapPage: BUTTON, pages: TABS }, { describe: false })).toBe(
      `- [Button](${base}/components/button/configurator.md): Tabs: \`configurator\` (per framework), \`usage\`.`
    );
  });

  it('marks a page with a status, such as a deprecated component', () => {
    const display = withTab('components/display/configurator', true, 'Configurator', 'Explore Display.');
    const sitemapPage = { route: 'components/display', title: 'Display', status: 'deprecated' };

    expect(indexEntry(output, { sitemapPage, pages: [display] })).toBe(
      `- [Display](${base}/components/display/configurator.md) (deprecated): Explore Display. Tabs: \`configurator\` (per framework).`
    );
  });

  it('marks a page without tabs that differs per framework', () => {
    const changelog = { ...page('news/changelog', true), metadata: { description: 'Every release.' } };

    expect(indexEntry(output, { sitemapPage: CHANGELOG, pages: [changelog] })).toBe(
      `- [Changelog](${base}/news/changelog.md): Every release. Per framework.`
    );
    expect(indexEntry(output, { sitemapPage: CHANGELOG, pages: [{ ...changelog, differs: false }] })).toBe(
      `- [Changelog](${base}/news/changelog.md): Every release.`
    );
  });

  it('links the examples a page brings along as files', () => {
    const header = {
      ...page('patterns/header'),
      metadata: { description: 'Design a header.' },
      documents: [OVERLAY],
    };

    expect(indexEntry(output, { sitemapPage: { route: 'patterns/header', title: 'Header' }, pages: [header] })).toBe(
      `- [Header](${base}/patterns/header.md): Design a header. ` +
        `Code: [Header: Overlay](${base}/examples/patterns/header/overlay.md).`
    );
  });

  it('fails for an output that names no index', () => {
    const { index: _index, ...withoutIndex } = definition;

    expect(() => indexEntry({ ...output, definition: withoutIndex }, { sitemapPage: BUTTON, pages: [USAGE] })).toThrow(
      'Output "markdown": names no `index`, which the links of its entries are written from.'
    );
  });

  it('links a page that is published elsewhere there, with what it holds', () => {
    const linked = { url: 'https://example.com/CHANGELOG.md', description: 'Every release.' };

    expect(indexEntry(output, { sitemapPage: CHANGELOG, linked })).toBe(
      '- [Changelog](https://example.com/CHANGELOG.md): Every release.'
    );
  });
});

describe('indexSections', () => {
  const index = [
    {
      category: { route: 'components', title: 'Components', description: 'Every component.' },
      entries: [{ sitemapPage: { route: 'components/button', title: 'Button' }, pages: [USAGE] }],
    },
    {
      category: { route: 'news', title: 'News' },
      entries: [
        {
          sitemapPage: { route: 'news/changelog', title: 'Changelog' },
          linked: { url: 'https://example.com/CHANGELOG.md', description: 'Every release.' },
        },
      ],
    },
  ];

  it('writes a section per category, with its description and the line of each of its pages', () => {
    expect(indexSections({ ...output, index })).toEqual([
      '',
      '## Components',
      '',
      'Every component.',
      '',
      `- [Button](${base}/components/button/usage.md)`,
      '',
      '## News',
      '',
      '- [Changelog](https://example.com/CHANGELOG.md): Every release.',
    ]);
  });

  it('leaves out a description that says the same of another page of the category but for their names', () => {
    const entry = (name: string, description: string) => ({
      sitemapPage: { route: `components/${name.toLowerCase()}`, title: name },
      pages: [{ ...page(`components/${name.toLowerCase()}`), metadata: { description } }],
    });
    const components = {
      category: { route: 'components', title: 'Components' },
      entries: [
        entry('Introduction', 'An overview of every component.'),
        entry('Button', "Learn how to use the Porsche Design System's Button component."),
        entry('Link', "Learn how to use the Porsche Design System's link component."),
      ],
    };
    const tokens = {
      category: { route: 'tokens', title: 'Tokens' },
      entries: [entry('Button', "Learn how to use the Porsche Design System's Button component.")],
    };

    expect(indexSections({ ...output, index: [components, tokens] }).filter((line) => line.startsWith('- '))).toEqual([
      `- [Introduction](${base}/components/introduction.md): An overview of every component.`,
      `- [Button](${base}/components/button.md)`,
      `- [Link](${base}/components/link.md)`,
      `- [Button](${base}/components/button.md): Learn how to use the Porsche Design System's Button component.`,
    ]);
  });

  it('writes the heading of a category at the level its index gives it', () => {
    expect(indexSections({ ...output, index }, { depth: 3 })).toContain('### Components');
  });
});
