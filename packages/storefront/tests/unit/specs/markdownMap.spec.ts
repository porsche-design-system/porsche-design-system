import type { Page, PageDocument } from '@porsche-design-system/docs-components/markdown';
import { describe, expect, it } from 'vitest';
import { documentFile, htmlLink, llmsTxtEntry, markdownFile, markdownLinks } from '@/utils/markdownMap';

const page = (route: string, kind: Page['kind']): Page => ({
  route,
  file: `${route}/page.mdx`,
  metadata: {},
  kind,
  frameworks: kind === 'specific' ? ['react'] : ['vanilla-js', 'angular', 'react', 'vue'],
  trees: {},
  documents: [],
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

  it('links the variant of a page that differs per framework from a page written for one framework', () => {
    const gettingStarted = page('developing/react/getting-started', 'specific');

    expect(
      resolve(
        { kind: 'page', route: CONFIGURATOR.route, hash: '#slots', page: CONFIGURATOR },
        { page: gettingStarted, framework: 'react' }
      )
    ).toBe('https://designsystem.porsche.com/v4/components/button/configurator.react.md#slots');
  });
});

describe('documents', () => {
  const OVERLAY: PageDocument = {
    kind: 'example-code',
    id: 'patterns/header/overlay',
    title: 'Header: Overlay',
    url: '/examples/patterns/header/overlay/index.html',
    tree: { type: 'root', children: [] },
  };
  const HEADER = page('patterns/header', 'independent');

  it('places the code of a pattern or template next to its built page', () => {
    expect(documentFile(OVERLAY)).toBe('examples/patterns/header/overlay.md');
  });

  it('links a document where it is placed, and an anchor within the document as an anchor', () => {
    expect(resolve({ kind: 'document', document: OVERLAY, hash: '' }, { page: HEADER })).toBe(
      'https://designsystem.porsche.com/v4/examples/patterns/header/overlay.md'
    );
    expect(
      resolve({ kind: 'document', document: OVERLAY, hash: '#indexhtml' }, { page: HEADER, document: OVERLAY })
    ).toBe('#indexhtml');
  });

  it('links the page from its document at its file, not as an anchor of the document', () => {
    expect(
      resolve(
        { kind: 'page', route: HEADER.route, hash: '#overlay', page: HEADER },
        { page: HEADER, document: OVERLAY }
      )
    ).toBe('https://designsystem.porsche.com/v4/patterns/header.md#overlay');
  });

  it('links the documents of a page in its entry of llms.txt', () => {
    const header = { ...HEADER, metadata: { description: 'Design a header.' }, documents: [OVERLAY] };

    expect(llmsTxtEntry('https://designsystem.porsche.com/v4', 'Header', 'patterns/header', [header])).toBe(
      '- [Header](https://designsystem.porsche.com/v4/patterns/header.md): Design a header. ' +
        'Code: [Header: Overlay](https://designsystem.porsche.com/v4/examples/patterns/header/overlay.md).'
    );
  });
});

describe('markdownFile', () => {
  it('places a page at its route, and its variant for a framework where it differs per framework', () => {
    expect(markdownFile(USAGE, 'react')).toBe('components/button/usage.md');
    expect(markdownFile(CONFIGURATOR)).toBe('components/button/configurator.md');
    expect(markdownFile(CONFIGURATOR, 'vue')).toBe('components/button/configurator.vue.md');
  });
});

describe('htmlLink', () => {
  it('links the HTML page of a route below the base path', () => {
    expect(htmlLink('/pr-4777', 'partials/introduction')).toBe('/pr-4777/partials/introduction/');
    expect(htmlLink('', '')).toBe('/');
  });
});

describe('llmsTxtEntry', () => {
  const base = 'https://designsystem.porsche.com/v4';
  const withTab = (route: string, kind: Page['kind'], tab: string, description?: string): Page => ({
    ...page(route, kind),
    metadata: { description },
    place: { ...page(route, kind).place, tab },
  });

  it('links the first tab and names the tabs, marking those that differ per framework', () => {
    const tabs = [
      withTab('components/button/configurator', 'switchable', 'Configurator', 'Explore the Button component.'),
      withTab('components/button/usage', 'independent', 'Usage'),
    ];

    expect(llmsTxtEntry(base, 'Button', 'components/button', tabs)).toBe(
      `- [Button](${base}/components/button/configurator.md): Explore the Button component. ` +
        'Tabs: `configurator` (per framework), `usage`.'
    );
  });

  it('marks a page with a status, such as a deprecated component', () => {
    const display = withTab('components/display/configurator', 'switchable', 'Configurator', 'Explore Display.');
    const deprecated = {
      ...display,
      place: { ...display.place, sitemapPage: { ...display.place.sitemapPage, status: 'deprecated' } },
    };

    expect(llmsTxtEntry(base, 'Display', 'components/display', [deprecated])).toBe(
      `- [Display](${base}/components/display/configurator.md) (deprecated): Explore Display. Tabs: \`configurator\` (per framework).`
    );
  });

  it('marks a page without tabs that differs per framework', () => {
    const changelog = { ...page('news/changelog', 'switchable'), metadata: { description: 'Every release.' } };

    expect(llmsTxtEntry(base, 'Changelog', 'news/changelog', [changelog])).toBe(
      `- [Changelog](${base}/news/changelog.md): Every release. Per framework.`
    );
    expect(llmsTxtEntry(base, 'Changelog', 'news/changelog', [{ ...changelog, kind: 'independent' }])).toBe(
      `- [Changelog](${base}/news/changelog.md): Every release.`
    );
  });
});
