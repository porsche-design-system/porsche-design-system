import path from 'node:path';
import { FRAMEWORKS, type Framework } from '@porsche-design-system/shared/models';
import { type OutputDefinition, resolveOutput } from '../../../src/renderer';

/**
 * Resolves an output of a small site of fixtures and prints one of its pages as JSON: whether it differs per framework,
 * its metadata and the files written for it and for the examples it brings along. The other routes stand for pages of
 * the site the output has no file for.
 */

const [target] = process.argv.slice(2);
const SITE_PAGES = ['page', 'switchable', 'specific', 'links'];
const OTHER_ROUTES = [
  'partials/introduction',
  'components/button',
  'developing/vanilla-js/getting-started',
  'tailwindcss/introduction',
];

/** What the sitemap would name for the fixtures written for one framework. */
const FRAMEWORK_OF: Record<string, string> = { specific: 'react', links: 'react', 'invalid-framework': 'js' };

/** Like the Storefront's Markdown: a file per page, one per framework where the page differs, and the code of a pattern as a file. */
const definition: OutputDefinition = {
  name: 'fixtures',
  frameworks: FRAMEWORKS,
  path: ({ route, framework }) => (framework ? `${route}.${framework}.md` : `${route}.md`),
  examples: { pattern: (id) => `example-code/${id}.md` },
  links: {
    file: (file) => `/v4/${file}`,
    page: (route) => `/v4/${route}/`,
    asset: (file) => `/v4/${file}`,
  },
};

const routes = [...new Set([...SITE_PAGES, target])];
const output = await resolveOutput(definition, {
  pages: routes.map((route) => ({
    route,
    file: path.join(import.meta.dirname, `${route}.mdx`),
    place: { category: { route: 'fixtures', title: 'Fixtures' }, sitemapPage: { route, title: route } },
    framework: FRAMEWORK_OF[route] as Framework | undefined,
  })),
  routes: [...routes, ...OTHER_ROUTES],
  redirects: new Map(),
  files: ['assets/compulsory-statement.txt', 'assets/architecture.png', 'examples/patterns/header/overlay/index.html'],
});

const page = output.pages.find(({ route }) => route === target);
if (!page) {
  throw new Error(`No fixture ${target}`);
}

const files: Record<string, string> = {};
const documents: Record<string, string> = {};
for (const file of output.files) {
  if (file.page === page && file.type !== 'variants') {
    (file.type === 'example' ? documents : files)[file.path] = output.toMarkdown(file);
  }
}

process.stdout.write(
  JSON.stringify({ differs: page.differs, frameworks: page.frameworks, metadata: page.metadata, files, documents })
);
