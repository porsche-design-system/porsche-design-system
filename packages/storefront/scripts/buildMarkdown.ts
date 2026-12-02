import fs from 'node:fs';
import path from 'node:path';
import {
  collectPages,
  createSite,
  type Page,
  pageTitle,
  pageToMarkdown,
} from '@porsche-design-system/docs-components/markdown';
import { FRAMEWORKS, type Framework, frameworkNameMap } from '@porsche-design-system/shared/models';
import type { Heading, Root } from 'mdast';
import { toString as toText } from 'mdast-util-to-string';
import { getHeadingAnchorId } from '../src/links';
import { markdownLinks, markdownMap, pageIndexFile } from '../src/utils/markdownMap';
import { getPublicFiles, getStorefrontPages } from '../src/utils/markdownPages';
import { getStorefrontUrl } from '../src/utils/storefrontUrl';

/**
 * Writes the Storefront's Markdown into the static export, next to its HTML, so agents can read the Storefront
 * (`docs/docs-components-design.md`):
 *
 * - a file per tab, at its route, with a file per framework where the tab differs per framework;
 * - an index of the tabs of every page with tabs, at the page's route;
 * - `llms.txt`, the index of the pages, by category;
 * - a `<link rel="alternate" type="text/markdown">` in the HTML of every page with Markdown.
 *
 * Every link is absolute, below the deployment's base path. A broken link fails the build. Runs after `next build`,
 * whose export it writes into.
 */

const INTRODUCTION = '> Design tokens, web components and framework wrappers for building Porsche web applications.';

const outDir = path.resolve(import.meta.dirname, '../dist');
const baseUrl = getStorefrontUrl();

const write = (file: string, content: string): void => {
  const target = path.join(outDir, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
};

const fileOf = (page: Page, framework?: Framework): string => {
  const location = markdownMap.locate(page, framework);
  if (!location) {
    throw new Error(`[storefront] ${page.route} is flagged for Markdown, but the Markdown map leaves it out`);
  }
  return location.file;
};

const url = (file: string): string => `${baseUrl}/${file}`;

const link = (title: string, file: string): string => `[${title}](${url(file)})`;

const variantLinks = (page: Page): string[] =>
  FRAMEWORKS.map((framework) => link(frameworkNameMap[framework], fileOf(page, framework)));

/** The plain `.md` of a tab with framework variants, so a guessed URL never returns code for the wrong framework. */
const variantIndex = (page: Page): string =>
  [
    `# ${pageTitle(page)}`,
    '',
    "This page differs per framework. Read the variant for your project's framework:",
    '',
    ...variantLinks(page).map((variant) => `- ${variant}`),
    '',
  ].join('\n');

/** The `##` headings of a tab, so an index can say what it covers. */
const sectionsOf = (page: Page): string[] => {
  const tree = page.trees[page.frameworks[0]] as Root;
  return tree.children
    .filter((node): node is Heading => node.type === 'heading' && node.depth === 2)
    .map((heading) => toText(heading));
};

/** A tab in the index of its page: its link, description, framework variants and sections. */
const tabEntry = (page: Page): string => {
  const notes = [
    page.metadata.description,
    page.kind === 'switchable' ? `Per framework: ${variantLinks(page).join(' · ')}.` : undefined,
    sectionsOf(page).length ? `Sections: ${sectionsOf(page).join(', ')}.` : undefined,
  ].filter(Boolean);
  return `- ${link(page.place.tab ?? pageTitle(page), fileOf(page))}${notes.length ? `: ${notes.join(' ')}` : ''}`;
};

/** The index of a page with tabs, at the page's route: one entry per tab with Markdown, in the order of the tabs. */
const pageIndex = (title: string, tabs: Page[]): string =>
  [`# ${title}`, '', `The tabs of ${title}:`, '', ...tabs.map(tabEntry), ''].join('\n');

const HTML_ALTERNATE = /<link rel="alternate" type="text\/markdown"[^>]*>/g;

/** Links the Markdown of a route from its HTML page, so an agent that fetches the HTML finds it. */
const addAlternateLinks = (route: string, alternates: { href: string; title: string }[]): void => {
  const file = path.join(outDir, route, 'index.html');
  if (!fs.existsSync(file)) {
    throw new Error(`[storefront] the HTML of /${route} is missing in "dist"`);
  }
  const links = alternates
    .map(({ href, title }) => `<link rel="alternate" type="text/markdown" href="${href}" title="${title}"/>`)
    .join('');
  const html = fs.readFileSync(file, 'utf8').replace(HTML_ALTERNATE, '');
  fs.writeFileSync(file, html.replace('</head>', `${links}</head>`));
};

const buildMarkdown = async (): Promise<void> => {
  if (!fs.existsSync(outDir)) {
    throw new Error('[storefront] "dist" is missing – run `next build` first, the Markdown is written into its export');
  }

  const { routes, markdownPages } = getStorefrontPages();
  const pages = await collectPages(markdownPages);
  const site = createSite(routes, pages, { files: getPublicFiles(), headingAnchor: getHeadingAnchorId });

  const tabsBySitemapPage = new Map<string, { title: string; tabs: Page[] }>();
  for (const page of pages.filter(({ place }) => place.tab)) {
    const { route, title } = page.place.sitemapPage;
    const entry = tabsBySitemapPage.get(route) ?? { title, tabs: [] };
    entry.tabs.push(page);
    tabsBySitemapPage.set(route, entry);
  }
  const resolve = markdownLinks(baseUrl, new Set(tabsBySitemapPage.keys()));

  for (const page of pages) {
    const markdown = { href: url(fileOf(page)), title: 'Markdown' };
    if (page.kind === 'switchable') {
      write(fileOf(page), variantIndex(page));
      for (const framework of FRAMEWORKS) {
        write(fileOf(page, framework), pageToMarkdown(page, framework, site, resolve));
      }
      addAlternateLinks(page.route, [
        markdown,
        ...FRAMEWORKS.map((framework) => ({
          href: url(fileOf(page, framework)),
          title: `Markdown for ${frameworkNameMap[framework]}`,
        })),
      ]);
    } else {
      const framework = page.kind === 'specific' ? page.frameworks[0] : undefined;
      write(fileOf(page), pageToMarkdown(page, framework, site, resolve));
      addAlternateLinks(page.route, [markdown]);
    }
  }

  for (const [route, { title, tabs }] of tabsBySitemapPage) {
    write(pageIndexFile(route), pageIndex(title, tabs));
    addAlternateLinks(route, [{ href: url(pageIndexFile(route)), title: 'Markdown' }]);
  }

  /** One entry per sitemap page, in sitemap order: its index, or the page itself without tabs. */
  const sections = new Map<string, { description?: string; entries: string[] }>();
  const listed = new Set<string>();
  for (const page of pages) {
    const { category, sitemapPage } = page.place;
    if (listed.has(sitemapPage.route)) {
      continue;
    }
    listed.add(sitemapPage.route);
    const file = page.place.tab ? pageIndexFile(sitemapPage.route) : fileOf(page);
    const description = page.metadata.description;
    const section = sections.get(category.title) ?? { description: category.description, entries: [] };
    section.entries.push(`- ${link(sitemapPage.title, file)}${description ? `: ${description}` : ''}`);
    sections.set(category.title, section);
  }

  write(
    'llms.txt',
    [
      '# Porsche Design System',
      '',
      INTRODUCTION,
      '',
      [
        'Each entry links a page, or the index of its tabs.',
        ...(pages.some(({ kind }) => kind === 'switchable')
          ? [
              'A page that differs per framework has a file per framework next to it, `<page>.<framework>.md` for ' +
                `${FRAMEWORKS.map((framework) => `\`${framework}\``).join(', ')}; its plain \`.md\` lists them.`,
            ]
          : []),
      ].join(' '),
      ...[...sections].flatMap(([title, { description, entries }]) => [
        '',
        `## ${title}`,
        '',
        ...(description ? [description, ''] : []),
        ...entries,
      ]),
      '',
    ].join('\n')
  );

  console.warn(
    `[storefront] wrote ${pages.length} Markdown page(s), ${tabsBySitemapPage.size} page index(es) and llms.txt to "dist"`
  );
};

buildMarkdown().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
