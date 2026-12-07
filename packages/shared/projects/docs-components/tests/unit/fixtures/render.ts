import path from 'node:path';
import { FRAMEWORKS, type Framework } from '@porsche-design-system/shared/models';
import {
  collectPages,
  createSite,
  documentToMarkdown,
  type LinkResolver,
  type Page,
  type PageDocument,
  pageToMarkdown,
} from '../../../src/renderer';

/**
 * Renders one fixture page within a small site of fixtures and prints its kind, metadata and the files written for it
 * and for the documents it brings along, as JSON. The other routes stand for Storefront pages without Markdown.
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

const routes = [...new Set([...SITE_PAGES, target])];
const pages = await collectPages(
  routes.map((route) => ({
    route,
    file: path.join(import.meta.dirname, `${route}.mdx`),
    place: { category: { route: 'fixtures', title: 'Fixtures' }, sitemapPage: { route, title: route } },
    framework: FRAMEWORK_OF[route] as Framework | undefined,
  }))
);
const site = createSite([...routes, ...OTHER_ROUTES], pages, {
  files: ['assets/compulsory-statement.txt', 'assets/architecture.png', 'examples/patterns/header/overlay/index.html'],
});
const page = pages.find(({ route }) => route === target);
if (!page) {
  throw new Error(`No fixture ${target}`);
}

/** Like the Storefront's Markdown: a file per page, one per framework where the page differs. */
const fileOf = (page: Page, framework?: string): string =>
  page.kind === 'switchable' && framework ? `${page.route}.${framework}.md` : `${page.route}.md`;

/** Like the Storefront's map: where an output places the documents of each kind. */
const documentFileOf = ({ kind, id }: PageDocument): string => `${kind}/${id}.md`;

/**
 * Like the Storefront's resolver: a page's Markdown or, without Markdown, its HTML page; a file as it is; a document
 * where the output places it.
 */
const resolve: LinkResolver = ({ kind, route, hash, page, document }, source) => {
  if (kind === 'document') {
    return `/v4/${documentFileOf(document)}${hash}`;
  }
  if (kind === 'file') {
    return `/v4/${route}`;
  }
  if (!page) {
    return `/v4/${route}/${hash}`;
  }
  const file = fileOf(page, source.framework);
  return hash && file === fileOf(source.page, source.framework) ? hash : `/v4/${file}${hash}`;
};

const variants = page.kind === 'switchable' ? FRAMEWORKS : [page.kind === 'specific' ? page.frameworks[0] : undefined];
const files = Object.fromEntries(
  variants.map((framework) => [
    fileOf(page, page.kind === 'switchable' ? framework : undefined),
    pageToMarkdown(page, framework, site, resolve),
  ])
);

const documents = Object.fromEntries(
  page.documents.map((document) => [documentFileOf(document), documentToMarkdown(page, document, site, resolve)])
);

process.stdout.write(
  JSON.stringify({ kind: page.kind, frameworks: page.frameworks, metadata: page.metadata, files, documents })
);
