import fs from 'node:fs';
import type { Framework } from '@porsche-design-system/shared/models';
import type { MarkdownOptions, PageDocument } from './define';
import {
  assertFramework,
  collectPages,
  createSite,
  documentToMarkdown,
  type LinkResolver,
  type Page,
  type PagePlace,
  type PageSource,
  pageToMarkdown,
  type SiteOptions,
} from './pages';

/**
 * An output is the Markdown of a site, written for a destination: next to the HTML of the Storefront, or into a skill.
 * Every output is rendered from the same pages. What it places differently from the site is stated in its definition,
 * in one place, and `resolveOutput` turns the definition and the pages of the site into the files of the output. No
 * component and no step of the rendering decides where something is written.
 */

// The routes of pages, without slashes at their ends: `scss/border/examples`. A segment of `*` stands for any segment
// and `{a,b}` for either of them: `{scss,emotion}/*/examples`. With `except`, the routes that match one of its
// patterns are left. (A line comment, as a pattern holds the end of a block comment.)
export type RoutePattern = string | { match: string; except?: readonly string[] };

export type OutputDefinition = {
  /** Names the output in its description and in errors, e.g. `markdown`. */
  name: string;
  /**
   * The frameworks the output is written for. A page is rendered for each of them and gets a file for each where its
   * renderings differ, one file otherwise. A page written for one framework is rendered for that one, and left out of
   * an output that is not written for it.
   */
  frameworks: readonly Framework[];
  /** The pages of the site the output leaves out, e.g. a tab that holds nothing but previews. */
  exclude?: readonly RoutePattern[];
  /**
   * The pages published elsewhere, by their route: the output writes no file for them, and its index links them
   * there, in their place.
   */
  linked?: Readonly<Record<string, { url: string; description: string }>>;
  /** The pages the output writes that the site doesn't list, after its own. */
  extra?: readonly PageSource[];
  /**
   * Where a page is written, by its route. `framework` is passed for a page whose renderings differ: once for each
   * framework, and not at all for the file that lists those of the frameworks.
   */
  path: (page: { route: string; framework?: Framework }) => string;
  /**
   * The kinds of examples written as files of their own, with where each goes by the id of the example, e.g. the code
   * of a `pattern`. The page that shows such an example links its file; an example of any other kind is written
   * inline, where the page shows it.
   */
  examples?: Readonly<Record<string, (id: string) => string>>;
  /**
   * The file that lists the pages of the output, e.g. `llms.txt` or the `SKILL.md` of a skill: where it is written,
   * which the links of its entries are written from. `introduction` names an MDX file it starts with, such as the
   * instructions of a skill. That is rendered like a page, with the links of the output, but is no page of it.
   */
  index?: { path: string; introduction?: string };
  /** How a file of the output links what a Storefront route, written in its MDX, names. */
  links: {
    /**
     * Another file of the output, by its path. `from` is the path of the file that holds the link, for an output
     * whose files link each other relatively.
     */
    file: (path: string, from: string) => string;
    /** A page of the site the output has no file for, by its route. */
    page: (route: string) => string;
    /** A file the site serves, by its path, e.g. `assets/pds-architecture.png`. */
    asset: (path: string) => string;
  };
};

/** The site an output is written from. */
export type OutputSources = SiteOptions & {
  /** Every page of the site, in its order. */
  pages: readonly PageSource[];
  /** Every route of the site, to check links against. */
  routes: readonly string[];
  /** Where each route that only redirects leads, e.g. a page with tabs to its first tab. */
  redirects: ReadonlyMap<string, string>;
};

/**
 * A file of an output.
 * - `page`: a page, or its rendering for `framework` where its renderings differ. `framework` is also set for a page
 *   written for one framework.
 * - `variants`: lists the files of a page whose renderings differ, at the path of the page.
 * - `example`: an example a page shows, as the document the page brings along.
 */
export type OutputFile =
  | { type: 'page'; path: string; page: Page; framework?: Framework }
  | { type: 'variants'; path: string; page: Page }
  | { type: 'example'; path: string; page: Page; document: PageDocument };

/**
 * A line of the index of an output: a page of the sitemap with the pages the output writes for it, its tabs or itself,
 * or with where it is published instead.
 */
export type IndexEntry = { sitemapPage: PagePlace['sitemapPage'] } & (
  | { pages: readonly Page[]; linked?: undefined }
  | { linked: { url: string; description: string }; pages?: undefined }
);

/** The entries of a category, as a section of the index. */
export type IndexSection = { category: PagePlace['category']; entries: readonly IndexEntry[] };

export type Output = {
  definition: OutputDefinition;
  /** The pages the output writes, in the order of the site, then those it adds. */
  pages: readonly Page[];
  /** Every file of the output: those of each page in the order of `pages`, then the examples. */
  files: readonly OutputFile[];
  /** The pages published elsewhere, in the order of the site. */
  linked: readonly { source: PageSource; url: string; description: string }[];
  /** The routes of the pages the definition leaves out. */
  excluded: readonly string[];
  /** The routes of the pages written for a framework the output is not written for. */
  otherFramework: readonly string[];
  /** Where a page is written, for `framework` where its renderings differ. */
  pathOf: (page: Page, framework?: Framework) => string;
  /** Where an example a page brings along is written. */
  examplePathOf: (document: PageDocument) => string;
  /** The page a route leads to in the output: its own, or the one it redirects to. */
  landingOf: (route: string) => Page | undefined;
  /**
   * What the index of the output lists: its pages by category and sitemap page, in the order of the site, a page
   * published elsewhere in its place and the pages the output adds last.
   */
  index: readonly IndexSection[];
  /** The MDX its index starts with (`index.introduction`), as Markdown with the links of the output; none without. */
  introductionToMarkdown: () => string | undefined;
  /** A page or an example as Markdown, with its links checked and resolved for the output. */
  toMarkdown: (file: Exclude<OutputFile, { type: 'variants' }>) => string;
};

/** Whether a segment of a route matches one of a pattern: any for `*`, either of them for `{a,b}`, itself otherwise. */
const matchesSegment = (pattern: string, segment: string): boolean => {
  if (pattern === '*') {
    return segment !== '';
  }
  return pattern.startsWith('{') && pattern.endsWith('}')
    ? pattern.slice(1, -1).split(',').includes(segment)
    : pattern === segment;
};

/** Segment by segment, without a regular expression, so no pattern can make matching slow. */
const matches = (pattern: string, route: string): boolean => {
  const patterns = pattern.split('/');
  const segments = route.split('/');
  return patterns.length === segments.length && patterns.every((part, index) => matchesSegment(part, segments[index]));
};

const patternsOf = (pattern: RoutePattern): { match: string; except: readonly string[] } =>
  typeof pattern === 'string' ? { match: pattern, except: [] } : { match: pattern.match, except: pattern.except ?? [] };

/** Whether a route matches a pattern, and none of its exceptions. */
export const matchesRoute = (pattern: RoutePattern, route: string): boolean => {
  const { match, except } = patternsOf(pattern);
  return matches(match, route) && !except.some((exception) => matches(exception, route));
};

/**
 * What is wrong with a rule of `exclude`: it matches no page, an exception of it matches none of the pages it
 * matches, or its exceptions leave it no page to exclude.
 */
const excludeProblems = (pattern: RoutePattern, routes: readonly string[]): string[] => {
  const { match, except } = patternsOf(pattern);
  const matched = routes.filter((route) => matches(match, route));
  if (matched.length === 0) {
    return [`\`exclude\` names "${match}", which matches no page`];
  }
  const idle = except.filter((exception) => !matched.some((route) => matches(exception, route)));
  return [
    ...idle.map((exception) => `\`exclude\` excepts "${exception}" from "${match}", which matches none of its pages`),
    ...(matched.some((route) => matchesRoute(pattern, route))
      ? []
      : [`\`exclude\` names "${match}", whose exceptions leave it no page`]),
  ];
};

/**
 * Fails for what a definition names that the site doesn't have, so a renamed or removed page cannot leave a rule
 * behind that no longer applies.
 */
const validate = ({ name, exclude = [], linked = {} }: OutputDefinition, routes: readonly string[]): void => {
  const problems = [
    ...exclude.flatMap((pattern) => excludeProblems(pattern, routes)),
    ...Object.keys(linked)
      .filter((route) => !routes.includes(route))
      .map((route) => `\`linked\` names "${route}", which is no page`),
  ];
  if (problems.length > 0) {
    throw new Error(`Output "${name}": ${problems.join('; ')}.`);
  }
};

/** Where a definition writes a page and an example a page brings along. */
export const outputPaths = ({ path, examples = {} }: OutputDefinition): Pick<Output, 'pathOf' | 'examplePathOf'> => ({
  pathOf: (page, framework) => path({ route: page.route, framework: page.differs ? framework : undefined }),
  examplePathOf: ({ kind, id }) => examples[kind](id),
});

/**
 * The files of an output: selects the pages of the site its definition writes, renders them for its frameworks, and
 * places them and the examples they bring along. The Markdown of a file is resolved when it is asked for
 * (`toMarkdown`), once every file is known, which a link may lead to.
 */
export const resolveOutput = async (
  definition: OutputDefinition,
  { pages: sitePages, routes, redirects, files: assets, headingAnchor }: OutputSources,
  { version }: Pick<MarkdownOptions, 'version'> = {}
): Promise<Output> => {
  const { name, frameworks, exclude = [], linked = {}, extra = [], examples = {}, index, links } = definition;
  validate(
    definition,
    sitePages.map(({ route }) => route)
  );

  const written: PageSource[] = [];
  const linkedPages: Output['linked'][number][] = [];
  const excluded: string[] = [];
  const otherFramework: string[] = [];
  for (const source of [...sitePages, ...extra]) {
    assertFramework(source);
    if (source.route in linked) {
      linkedPages.push({ source, ...linked[source.route] });
    } else if (exclude.some((pattern) => matchesRoute(pattern, source.route))) {
      excluded.push(source.route);
    } else if (source.framework !== undefined && !frameworks.includes(source.framework)) {
      otherFramework.push(source.route);
    } else if (fs.existsSync(source.file)) {
      written.push(source);
    } else {
      throw new Error(`Output "${name}": /${source.route} has no ${source.file} to write.`);
    }
  }

  const collectOptions = { version, frameworks, exampleFiles: Object.keys(examples) };
  const pages = await collectPages(written, collectOptions);
  const site = createSite(routes, pages, { files: assets, headingAnchor });

  /** The MDX the index starts with: rendered like a page, but no page of the output, so no link leads to it. */
  let introduction: Page | undefined;
  if (index?.introduction) {
    const place = { category: { route: '', title: name }, sitemapPage: { route: index.path, title: index.path } };
    [introduction] = await collectPages([{ route: index.path, file: index.introduction, place }], collectOptions);
    if (introduction.differs || introduction.documents.length > 0) {
      throw new Error(
        `Output "${name}": ${index.introduction} ${
          introduction.differs ? 'differs per framework' : 'shows an example that is a file of its own'
        }, but the introduction of an index is one file.`
      );
    }
  }

  const { pathOf, examplePathOf } = outputPaths(definition);

  /** The pages of each page of the site that has tabs, by its route; a page without tabs is its own only entry. */
  const tabs = new Map<string, Page[]>();
  for (const page of pages) {
    const { route } = page.place.sitemapPage;
    tabs.set(route, [...(tabs.get(route) ?? []), page]);
  }
  /** Where a route that redirects leads: the page the site redirects to or, where the output leaves that out, its first tab that is written. */
  const landingOf: Output['landingOf'] = (route) => site.pages.get(redirects.get(route) ?? '') ?? tabs.get(route)?.[0];

  /**
   * What a link names, as the file it is in links it: another file of the output where it has one, in the framework
   * the file is written for; the page of the site or the file it serves otherwise. An anchor within the same file
   * stays an anchor.
   */
  const resolve: LinkResolver = ({ kind, route, hash, page, document }, source) => {
    if (kind === 'file') {
      return links.asset(route);
    }
    const own =
      index && source.page === introduction
        ? index.path
        : source.document
          ? examplePathOf(source.document)
          : pathOf(source.page, source.framework);
    const fileLink = (path: string): string => (hash && path === own ? hash : `${links.file(path, own)}${hash}`);
    if (kind === 'document') {
      return fileLink(examplePathOf(document));
    }
    const target = page ?? landingOf(route);
    return target ? fileLink(pathOf(target, source.framework)) : `${links.page(route)}${hash}`;
  };

  const files: OutputFile[] = [
    ...pages.flatMap((page): OutputFile[] =>
      page.differs
        ? [
            { type: 'variants', path: pathOf(page), page },
            ...page.frameworks.map(
              (framework): OutputFile => ({ type: 'page', path: pathOf(page, framework), page, framework })
            ),
          ]
        : [{ type: 'page', path: pathOf(page), page, framework: page.framework }]
    ),
    ...pages.flatMap((page) =>
      page.documents.map((document): OutputFile => ({ type: 'example', path: examplePathOf(document), page, document }))
    ),
  ];
  const paths = [...files.map(({ path }) => path), ...(index ? [index.path] : [])];
  const twice = paths.filter((path, position) => paths.indexOf(path) !== position);
  if (twice.length > 0) {
    throw new Error(`Output "${name}": writes ${[...new Set(twice)].join(', ')} more than once.`);
  }

  /** One entry per sitemap page, in the order of the site, then of the pages the output adds; grouped by category. */
  const order = [...new Set([...sitePages, ...extra].map(({ place }) => place.sitemapPage.route))];
  const entries = [
    ...[...tabs.values()].map((tabPages) => ({
      place: tabPages[0].place,
      entry: { sitemapPage: tabPages[0].place.sitemapPage, pages: tabPages } satisfies IndexEntry,
    })),
    ...linkedPages.map(({ source: { place }, url, description }) => ({
      place,
      entry: { sitemapPage: place.sitemapPage, linked: { url, description } } satisfies IndexEntry,
    })),
  ].sort((a, b) => order.indexOf(a.place.sitemapPage.route) - order.indexOf(b.place.sitemapPage.route));
  const sections = new Map<string, { category: PagePlace['category']; entries: IndexEntry[] }>();
  for (const { place, entry } of entries) {
    const section = sections.get(place.category.title) ?? { category: place.category, entries: [] };
    section.entries.push(entry);
    sections.set(place.category.title, section);
  }

  return {
    definition,
    pages,
    files,
    linked: linkedPages,
    excluded,
    otherFramework,
    pathOf,
    examplePathOf,
    landingOf,
    index: [...sections.values()],
    introductionToMarkdown: () => introduction && pageToMarkdown(introduction, undefined, site, resolve),
    toMarkdown: (file) =>
      file.type === 'example'
        ? documentToMarkdown(file.page, file.document, site, resolve)
        : pageToMarkdown(file.page, file.framework, site, resolve),
  };
};

/** `a.react.md`, `a.vue.md` → `a.{react,vue}.md`: the paths of the files of a page, in one. */
const together = (paths: readonly string[]): string => {
  const [first] = paths;
  let start = 0;
  while (start < first.length && paths.every((path) => path[start] === first[start])) {
    start++;
  }
  let end = 0;
  while (
    end < first.length - start &&
    paths.every((path) => path.length - end > start && path.at(-1 - end) === first.at(-1 - end))
  ) {
    end++;
  }
  const middle = paths.map((path) => path.slice(start, path.length - end));
  return `${first.slice(0, start)}{${middle.join(',')}}${first.slice(first.length - end)}`;
};

/**
 * An output as text: what its definition resolves to, to read and to compare. Every page with the files it is written
 * to, every example that is a file of its own with the page that shows it, and what the output leaves out, with the
 * reason.
 */
export const describeOutput = ({
  definition,
  pages,
  files,
  linked,
  excluded,
  otherFramework,
  pathOf,
}: Output): string => {
  const section = (title: string, lines: readonly string[]): string[] =>
    lines.length > 0 ? ['', `## ${title} (${lines.length})`, '', ...lines] : [];
  const examples = files.filter((file) => file.type === 'example');

  return [
    `# Output "${definition.name}"`,
    '',
    `Written for ${definition.frameworks.join(', ')}. ${files.length} files.`,
    ...section(
      'Pages: route → file',
      pages.map((page) => {
        if (page.differs) {
          return `${page.route} → ${pathOf(page)}, per framework ${together(
            page.frameworks.map((framework) => pathOf(page, framework))
          )}`;
        }
        return `${page.route} → ${pathOf(page)}${page.framework ? ` (${page.framework})` : ''}`;
      })
    ),
    ...section(
      'Examples as files: kind and id → file, with the page that shows it',
      examples.map(({ path, page, document }) => `${document.kind} ${document.id} → ${path} (${page.route})`)
    ),
    ...section(
      'Published elsewhere: route → URL',
      linked.map(({ source, url }) => `${source.route} → ${url}`)
    ),
    ...section('Left out', excluded),
    ...section('Written for another framework', otherFramework),
    '',
  ].join('\n');
};
