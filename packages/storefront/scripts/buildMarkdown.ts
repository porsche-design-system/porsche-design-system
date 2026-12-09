import fs from 'node:fs';
import path from 'node:path';
import {
  collectPages,
  createSite,
  documentToMarkdown,
  frontmatter,
  type Page,
  pageTitle,
  pageToMarkdown,
} from '@porsche-design-system/docs-components/markdown';
import { FRAMEWORKS, type Framework, frameworkNameMap } from '@porsche-design-system/shared/models';
import { getHeadingAnchorId } from '../src/links';
import { withMediaUrls } from '../src/utils/examples';
import { documentFile, htmlLink, llmsTxtEntry, markdownFile, markdownLinks } from '../src/utils/markdownMap';
import { BUILT_FILES, getPublicFiles, getStorefrontPages } from '../src/utils/markdownPages';
import { localPorscheDesignSystemVersion } from '../src/utils/porscheDesignSystemVersion';
import { getStorefrontUrl } from '../src/utils/storefrontUrl';

/**
 * Writes the Storefront's Markdown into the static export, next to its HTML, so agents can read the Storefront
 * (`docs/docs-components-design.md`):
 *
 * - a file per tab, at its route, with a file per framework where the tab differs per framework;
 * - a file per document a page brings along, such as the code of a pattern or template, where the map places it
 *   (`DOCUMENT_FILES`);
 * - YAML frontmatter at the top of each of them: title, description, URL of the HTML page, version and framework;
 * - `llms.txt`, the index of the pages, by category, with their tabs, which describes the paths and the frontmatter;
 * - a `<link rel="alternate" type="text/markdown">` and a `<link rel="describedby">` to `llms.txt` in the HTML of every
 *   page with Markdown.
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

const url = (file: string): string => `${baseUrl}/${file}`;

const link = (title: string, file: string): string => `[${title}](${url(file)})`;

/** The frontmatter of a file: what it is, the HTML page it mirrors and the version it describes. */
const meta = (fields: { title: string; description?: string; url: string; framework?: Framework }): string =>
  frontmatter({ ...fields, version: localPorscheDesignSystemVersion });

/**
 * The frontmatter of a page's file, or of its variant for a framework. Its title is the one of the HTML page, which
 * names the category, so the files of an agent are told apart: `Introduction - SCSS`, `Border: Usage - Emotion`.
 */
const pageMeta = (page: Page, framework?: Framework): string =>
  meta({
    title: page.metadata.title ?? pageTitle(page),
    description: page.metadata.description,
    url: htmlLink(baseUrl, page.route),
    framework,
  });

const variantLinks = (page: Page): string[] =>
  FRAMEWORKS.map((framework) => link(frameworkNameMap[framework], markdownFile(page, framework)));

/** The plain `.md` of a tab with framework variants, so a guessed URL never returns code for the wrong framework. */
const variantIndex = (page: Page): string =>
  pageMeta(page) +
  [
    `# ${pageTitle(page)}`,
    '',
    "This page differs per framework. Read the variant for your project's framework:",
    '',
    ...variantLinks(page).map((variant) => `- ${variant}`),
    '',
  ].join('\n');

/** How the Markdown follows the routes of the HTML pages, described once in `llms.txt`, with an example. */
const paths = (example: Page, exampleCode?: string): string[] => [
  'Each entry below links a page, or its first tab and names its tabs. The Markdown follows the routes of the HTML ' +
    'pages:',
  '',
  `- \`<route>.md\`: a page, or one of its tabs as \`<page>/<tab>.md\`, e.g. ${url(markdownFile(example))} for ` +
    `${htmlLink(baseUrl, example.route)}.`,
  `- \`<route>.<framework>.md\`: a page or tab marked *per framework* below, which differs per framework, for ` +
    `${FRAMEWORKS.map((framework) => `\`${framework}\``).join(', ')}; its \`<route>.md\` lists them.`,
  ...(exampleCode
    ? [
        '- `examples/<id>.md`: the code of a pattern or template, which the page that shows it links, e.g. ' +
          `${url(exampleCode)}.`,
      ]
    : []),
  '',
  'Every file starts with YAML frontmatter: its `title` and `description`, the `url` of its HTML page, the `version` of ' +
    'the Porsche Design System it describes and, for a page written for one framework, its `framework`. Pages with ' +
    'two or more sections start with a table of contents.',
];

const HTML_MARKDOWN_LINKS = /<link rel="alternate" type="text\/markdown"[^>]*>|<link rel="describedby"[^>]*>/g;

/** The routes whose HTML links its Markdown. */
const routesWithAlternates = new Set<string>();

/**
 * Links the Markdown of a route and `llms.txt`, which describes it, from its HTML page, so an agent that fetches the
 * HTML finds both. A page without Markdown links `llms.txt` alone.
 */
const addAlternateLinks = (route: string, alternates: { href: string; title: string }[]): void => {
  const file = path.join(outDir, route, 'index.html');
  if (!fs.existsSync(file)) {
    throw new Error(`[storefront] the HTML of /${route} is missing in "dist"`);
  }
  routesWithAlternates.add(route);
  const links = [
    ...alternates.map(
      ({ href, title }) => `<link rel="alternate" type="text/markdown" href="${href}" title="${title}"/>`
    ),
    `<link rel="describedby" href="${url('llms.txt')}"/>`,
  ].join('');
  const html = fs.readFileSync(file, 'utf8').replace(HTML_MARKDOWN_LINKS, '');
  fs.writeFileSync(file, html.replace('</head>', `${links}</head>`));
};

const buildMarkdown = async (): Promise<void> => {
  if (!fs.existsSync(outDir)) {
    throw new Error('[storefront] "dist" is missing – run `next build` first, the Markdown is written into its export');
  }

  const { routes, markdownPages, linkedPages, sitemapPages, landingRoutes } = getStorefrontPages();
  const pages = await collectPages(markdownPages, { version: localPorscheDesignSystemVersion });
  const site = createSite(routes, pages, {
    files: [...getPublicFiles(), ...BUILT_FILES],
    headingAnchor: getHeadingAnchorId,
  });

  /** The tabs of each sitemap page with Markdown, in sitemap order; a page without tabs is its own only entry. */
  const tabsBySitemapPage = new Map<string, Page[]>();
  for (const page of pages) {
    const { route } = page.place.sitemapPage;
    tabsBySitemapPage.set(route, [...(tabsBySitemapPage.get(route) ?? []), page]);
  }

  /**
   * Where a route that redirects leads in Markdown: the page its HTML redirects to, or, where that tab has no Markdown,
   * the first tab of the page that has.
   */
  const landingOf = (route: string): Page | undefined =>
    site.pages.get(landingRoutes.get(route) ?? '') ?? tabsBySitemapPage.get(route)?.[0];
  const resolve = markdownLinks(baseUrl, landingOf);

  for (const page of pages) {
    const markdown = { href: url(markdownFile(page)), title: 'Markdown' };
    if (page.kind === 'switchable') {
      write(markdownFile(page), variantIndex(page));
      for (const framework of FRAMEWORKS) {
        write(
          markdownFile(page, framework),
          pageMeta(page, framework) + pageToMarkdown(page, framework, site, resolve)
        );
      }
      addAlternateLinks(page.route, [
        markdown,
        ...FRAMEWORKS.map((framework) => ({
          href: url(markdownFile(page, framework)),
          title: `Markdown for ${frameworkNameMap[framework]}`,
        })),
      ]);
    } else {
      const framework = page.kind === 'specific' ? page.frameworks[0] : undefined;
      write(markdownFile(page), pageMeta(page, framework) + pageToMarkdown(page, framework, site, resolve));
      addAlternateLinks(page.route, [markdown]);
    }
  }

  /**
   * The documents the pages bring along, where the map places them. The frontmatter of a document names the HTML it is
   * the Markdown of; the code of an example names its media by their URLs in this deployment.
   */
  const documents = pages.flatMap((page) => page.documents.map((document) => ({ page, document })));
  for (const { page, document } of documents) {
    write(
      documentFile(document),
      meta({ title: document.title, description: document.description, url: `${baseUrl}${document.url}` }) +
        withMediaUrls(documentToMarkdown(page, document, site, resolve), baseUrl)
    );
  }

  /** The HTML of a page with tabs only redirects to its first tab, so it links that tab's Markdown, like a tab does. */
  for (const route of tabsBySitemapPage.keys()) {
    const landing = landingRoutes.has(route) ? landingOf(route) : undefined;
    if (landing) {
      addAlternateLinks(route, [{ href: url(markdownFile(landing)), title: 'Markdown' }]);
    }
  }

  /**
   * Every other page links `llms.txt` alone: the home page, which is where an agent given the address of the Storefront
   * starts, the categories and pages that only redirect, and a page whose Markdown is published elsewhere.
   */
  for (const route of new Set(['', ...routes])) {
    if (!routesWithAlternates.has(route) && fs.existsSync(path.join(outDir, route, 'index.html'))) {
      addAlternateLinks(route, []);
    }
  }

  /** One entry per sitemap page, in sitemap order, a page linked elsewhere in its place; the optional pages last. */
  const entries = [
    ...[...tabsBySitemapPage].map(([route, tabs]) => ({
      place: tabs[0].place,
      line: llmsTxtEntry(baseUrl, tabs[0].place.sitemapPage.title, route, tabs),
    })),
    ...linkedPages.map(({ place, url, description }) => ({
      place,
      line: `- [${place.sitemapPage.title}](${url}): ${description}`,
    })),
  ];
  const order = ({ place }: (typeof entries)[number]): number =>
    sitemapPages.includes(place.sitemapPage.route)
      ? sitemapPages.indexOf(place.sitemapPage.route)
      : sitemapPages.length;
  const sections = new Map<string, { description?: string; entries: string[] }>();
  for (const { place, line } of entries.sort((a, b) => order(a) - order(b))) {
    const section = sections.get(place.category.title) ?? { description: place.category.description, entries: [] };
    section.entries.push(line);
    sections.set(place.category.title, section);
  }

  write(
    'llms.txt',
    [
      '# Porsche Design System',
      '',
      INTRODUCTION,
      '',
      ...paths(pages[0], documents[0] && documentFile(documents[0].document)),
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
    `[storefront] wrote ${pages.length} Markdown page(s) of ${tabsBySitemapPage.size} sitemap page(s), ` +
      `${documents.length} document(s) they bring along and llms.txt to "dist"`
  );
};

buildMarkdown().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
