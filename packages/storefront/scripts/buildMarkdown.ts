import fs from 'node:fs';
import path from 'node:path';
import {
  describeOutput,
  frontmatter,
  type Page,
  pageTitle,
  resolveOutput,
} from '@porsche-design-system/docs-components/markdown';
import { FRAMEWORKS, type Framework, frameworkNameMap } from '@porsche-design-system/shared/models';
import { getHeadingAnchorId } from '../src/links';
import { llmsTxtEntry } from '../src/outputs/llmsTxt';
import { htmlLink, MARKDOWN_INDEX, markdownOutput } from '../src/outputs/markdown';
import { getPublicFiles, getSitemapSources } from '../src/outputs/sitemapSources';
import { withMediaUrls } from '../src/utils/examples';
import { localPorscheDesignSystemVersion } from '../src/utils/porscheDesignSystemVersion';
import { getStorefrontUrl } from '../src/utils/storefrontUrl';

/**
 * Writes the Storefront's Markdown into the static export, next to its HTML, so agents can read the Storefront:
 *
 * - the files of its definition (`src/outputs/markdown.ts`): a file per tab, at its route, with a file per framework
 *   where the tab differs per framework, and a file per example a page brings along, such as the code of a pattern;
 * - YAML frontmatter at the top of each of them: title, description, URL of the HTML page, version and framework;
 * - `llms.txt`, the index of the pages, by category, with their tabs, which describes the paths and the frontmatter;
 * - a `<link rel="alternate" type="text/markdown">` and a `<link rel="describedby">` to `llms.txt` in the HTML of every
 *   page with Markdown.
 *
 * Every link is absolute, below the deployment's base path. A broken link fails the build. Runs after `next build`,
 * whose export it writes into. What the definition resolved to is written to `generated/outputs/markdown.txt`, which
 * the unit tests compare with their snapshot.
 */

const INTRODUCTION = '> Design tokens, web components and framework wrappers for building Porsche web applications.';

const outDir = path.resolve(import.meta.dirname, '../dist');
const descriptionFile = path.resolve(import.meta.dirname, '../generated/outputs/markdown.txt');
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

/** The file at the path of a page that differs per framework, so a guessed URL never returns code for the wrong framework. */
const variantIndex = (page: Page, files: readonly { path: string; framework: Framework }[]): string =>
  pageMeta(page) +
  [
    `# ${pageTitle(page)}`,
    '',
    "This page differs per framework. Read the variant for your project's framework:",
    '',
    ...files.map(({ path: file, framework }) => `- ${link(frameworkNameMap[framework], file)}`),
    '',
  ].join('\n');

/** How the Markdown follows the routes of the HTML pages, described once in `llms.txt`, with an example. */
const paths = (example: string, exampleRoute: string, exampleCode?: string): string[] => [
  'Each entry below links a page, or its first tab and names its tabs. The Markdown follows the routes of the HTML ' +
    'pages:',
  '',
  `- \`<route>.md\`: a page, or one of its tabs as \`<page>/<tab>.md\`, e.g. ${url(example)} for ` +
    `${htmlLink(baseUrl, exampleRoute)}.`,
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

  const sources = getSitemapSources();
  const output = await resolveOutput(
    markdownOutput(baseUrl),
    { ...sources, files: [...getPublicFiles(), MARKDOWN_INDEX], headingAnchor: getHeadingAnchorId },
    { version: localPorscheDesignSystemVersion }
  );
  const { pages, files, linked, pathOf, landingOf } = output;

  for (const file of files) {
    if (file.type === 'example') {
      // The frontmatter of an example names the HTML it is the Markdown of; its code names its media by their URLs in
      // this deployment.
      const { title, description, url: builtPage } = file.document;
      write(
        file.path,
        meta({ title, description, url: `${baseUrl}${builtPage}` }) + withMediaUrls(output.toMarkdown(file), baseUrl)
      );
    } else if (file.type === 'variants') {
      const variants = files.flatMap((variant) =>
        variant.type === 'page' && variant.page === file.page && variant.framework
          ? [{ path: variant.path, framework: variant.framework }]
          : []
      );
      write(file.path, variantIndex(file.page, variants));
      addAlternateLinks(file.page.route, [
        { href: url(file.path), title: 'Markdown' },
        ...variants.map(({ path: variant, framework }) => ({
          href: url(variant),
          title: `Markdown for ${frameworkNameMap[framework]}`,
        })),
      ]);
    } else {
      write(file.path, pageMeta(file.page, file.framework) + output.toMarkdown(file));
      if (!file.page.differs) {
        addAlternateLinks(file.page.route, [{ href: url(file.path), title: 'Markdown' }]);
      }
    }
  }

  /** The tabs of each sitemap page with Markdown, in sitemap order; a page without tabs is its own only entry. */
  const tabsBySitemapPage = new Map<string, Page[]>();
  for (const page of pages) {
    const { route } = page.place.sitemapPage;
    tabsBySitemapPage.set(route, [...(tabsBySitemapPage.get(route) ?? []), page]);
  }

  /** The HTML of a page with tabs only redirects to its first tab, so it links that tab's Markdown, like a tab does. */
  for (const route of tabsBySitemapPage.keys()) {
    const landing = sources.redirects.has(route) ? landingOf(route) : undefined;
    if (landing) {
      addAlternateLinks(route, [{ href: url(pathOf(landing)), title: 'Markdown' }]);
    }
  }

  /**
   * Every other page links `llms.txt` alone: the home page, which is where an agent given the address of the Storefront
   * starts, the categories and pages that only redirect, and a page whose Markdown is published elsewhere.
   */
  for (const route of new Set(['', ...sources.routes])) {
    if (!routesWithAlternates.has(route) && fs.existsSync(path.join(outDir, route, 'index.html'))) {
      addAlternateLinks(route, []);
    }
  }

  /** One entry per sitemap page, in sitemap order, a page linked elsewhere in its place; the optional pages last. */
  const sitemapPages = [...new Set(sources.pages.map(({ place }) => place.sitemapPage.route))];
  const entries = [
    ...[...tabsBySitemapPage].map(([route, tabs]) => ({
      place: tabs[0].place,
      line: llmsTxtEntry(output, tabs[0].place.sitemapPage.title, route, tabs),
    })),
    ...linked.map(({ source: { place }, url: linkedUrl, description }) => ({
      place,
      line: `- [${place.sitemapPage.title}](${linkedUrl}): ${description}`,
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
    MARKDOWN_INDEX,
    [
      '# Porsche Design System',
      '',
      INTRODUCTION,
      '',
      ...paths(pathOf(pages[0]), pages[0].route, files.find(({ type }) => type === 'example')?.path),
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

  fs.mkdirSync(path.dirname(descriptionFile), { recursive: true });
  fs.writeFileSync(descriptionFile, describeOutput(output));

  console.warn(
    `[storefront] wrote ${pages.length} Markdown page(s) of ${tabsBySitemapPage.size} sitemap page(s), ` +
      `${files.filter(({ type }) => type === 'example').length} document(s) they bring along and llms.txt to "dist"`
  );
};

buildMarkdown().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
