import path from 'node:path';
import { FRAMEWORKS, type Framework } from '@porsche-design-system/shared/models';
import { describeOutput, type OutputDefinition, type PageSource, resolveOutput } from '../../../src/renderer';

/**
 * Resolves an output of a small site of fixtures by a definition, named by the first argument, and prints its
 * description and its files as JSON. The site has a page with tabs, `guide`, which redirects to its first tab, pages
 * written for React, and a page that shows a pattern.
 */

const [scenario] = process.argv.slice(2);

const source = (route: string, fixture: string, options: { tab?: string; framework?: Framework } = {}): PageSource => {
  const sitemapRoute = options.tab ? route.split('/').slice(0, -1).join('/') : route;
  return {
    route,
    file: path.join(import.meta.dirname, `${fixture}.mdx`),
    place: {
      category: { route: 'fixtures', title: 'Fixtures' },
      sitemapPage: { route: sitemapRoute, title: sitemapRoute },
      tab: options.tab,
    },
    framework: options.framework,
  };
};

const pages = [
  source('page', 'page'),
  source('guide/examples', 'page', { tab: 'Examples' }),
  source('guide/usage', 'switchable', { tab: 'Usage' }),
  source('styles/examples', 'page', { tab: 'Examples' }),
  source('specific', 'specific', { framework: 'react' }),
  source('patterns', 'documents'),
  source('redirects', 'redirects'),
  // Published elsewhere, so the site needs no source for it.
  source('changelog', 'changelog'),
];

/** Like the Storefront's Markdown: every framework, absolute links, the code of a pattern as a file. */
const web: OutputDefinition = {
  name: 'web',
  frameworks: FRAMEWORKS,
  exclude: [{ match: '*/examples', except: ['styles/*'] }],
  linked: { changelog: { url: 'https://example.com/CHANGELOG.md', description: 'Every release.' } },
  extra: [source('license', 'page')],
  path: ({ route, framework }) => (framework ? `${route}.${framework}.md` : `${route}.md`),
  examples: { pattern: (id) => `code/${id}.md` },
  links: {
    file: (file) => `/v4/${file}`,
    page: (route) => `/v4/${route}/`,
    asset: (file) => `/v4/${file}`,
  },
};

/** Like a skill: one framework, so one file per page, and the pages of the site it leaves out linked on the web. */
const skill: OutputDefinition = {
  name: 'skill',
  frameworks: ['vue'],
  exclude: ['page', 'changelog'],
  path: ({ route }) => `references/${route}.md`,
  examples: { pattern: (id) => `references/code/${id}.md` },
  links: {
    file: (file) => file,
    page: (route) => `https://example.com/${route}/`,
    asset: (file) => `https://example.com/${file}`,
  },
};

const DEFINITIONS: Record<string, OutputDefinition> = {
  web,
  skill,
  'unmatched-exclude': { ...web, exclude: ['*/examples', { match: 'guide/*', except: ['guide/api'] }, 'removed'] },
  // `styles/examples` is a page, but none `guide/*` matches; and `guide/*` excepts every page `guide/usage` matches.
  'idle-exception': {
    ...web,
    exclude: [
      { match: 'guide/*', except: ['styles/examples'] },
      { match: 'guide/usage', except: ['guide/*'] },
    ],
  },
  'unknown-linked': { ...web, linked: { 'news/changelog': { url: 'https://example.com', description: '' } } },
  'duplicate-path': { ...web, exclude: [], path: ({ route }) => `${route.split('/')[0]}.md` },
  'missing-source': { ...web, extra: [source('imprint', 'imprint')] },
  'no-example-file': { ...web, examples: {} },
};

const output = await resolveOutput(DEFINITIONS[scenario], {
  pages,
  routes: [
    'guide',
    'components/button',
    'developing/vanilla-js/getting-started',
    'tailwindcss/introduction',
    ...pages.map(({ route }) => route),
  ],
  redirects: new Map([['guide', 'guide/examples']]),
  files: ['examples/patterns/header/overlay/index.html'],
});

process.stdout.write(
  JSON.stringify({
    description: describeOutput(output),
    files: Object.fromEntries(
      output.files.map((file) => [file.path, file.type === 'variants' ? file.type : output.toMarkdown(file)])
    ),
    landing: output.landingOf('guide')?.route,
  })
);
