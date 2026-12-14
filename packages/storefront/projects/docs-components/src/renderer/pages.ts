import { FRAMEWORKS, type Framework, isFramework } from '@porsche-design-system/shared/models';
import { slug } from 'github-slugger';
import type { Nodes, Root } from 'mdast';
import { toString as toText } from 'mdast-util-to-string';
import { documentLink, isDocumentLink, type MarkdownOptions, type PageDocument } from './define';
import { importMdx, type PageMetadata, renderMdxModule } from './mdx';
import { serializeMarkdown } from './render';

/**
 * Collects pages and turns them into Markdown for a destination. Rendering keeps the Storefront's routes in every link;
 * they are checked here, once every page is known, and rewritten by the destination's resolver, because where a link
 * points depends on its target: whether it has Markdown, and whether that differs per framework. A page may bring
 * documents along, content it shows that is a file of its own in Markdown; the destination decides where each goes.
 */

/**
 * Where a page sits in the Storefront's tree (`src/sitemap.ts`), which every output derives its structure from.
 * - `category`: the top-level section, e.g. Developing, which groups the pages in `llms.txt`.
 * - `sitemapPage`: the sitemap page, e.g. React; for a tab, the page it belongs to.
 * - `tab`: the tab's title within that page; none for a page without tabs.
 */
export type PagePlace = {
  category: { route: string; title: string; description?: string };
  /** `status` marks the page in the index of an output, e.g. `deprecated` for a component. */
  sitemapPage: { route: string; title: string; status?: string };
  tab?: string;
};

/**
 * A page written as Markdown: its route without slashes (`developing/react/getting-started`), its source file, its
 * place in the tree and, for a page written for one framework, that framework (`framework` on its sitemap page).
 */
export type PageSource = { route: string; file: string; place: PagePlace; framework?: Framework };

export type Page = PageSource & {
  metadata: PageMetadata;
  /** The frameworks the page is rendered for: the one it is written for, or those of the output. */
  frameworks: Framework[];
  /** Whether its renderings differ, so that an output written for several frameworks writes a file for each. */
  differs: boolean;
  trees: Partial<Record<Framework, Root>>;
  /** The documents the page brings along, in the order it does. */
  documents: PageDocument[];
};

/** Every route of the Storefront, the pages among them that have Markdown, and the files it serves. */
export type Site = {
  hasRoute: (route: string) => boolean;
  /** Whether the site serves a file at this path, e.g. `assets/compulsory-statement.txt`. */
  hasFile: (path: string) => boolean;
  pages: ReadonlyMap<string, Page>;
  /** The document a link names (`documentLink`), among those the pages bring along. */
  documentOf: (link: string) => PageDocument | undefined;
  /** The anchors of the headings of a page, in every variant, or of a document. */
  anchorsOf: (content: Page | PageDocument) => ReadonlySet<string>;
};

export type SiteOptions = {
  /** The files the site serves, by their path without a leading slash, e.g. `assets/stackblitz-fork.png`. */
  files?: Iterable<string>;
  /** The anchor of a heading, as the HTML pages generate it; GitHub's slugs by default. */
  headingAnchor?: (heading: string) => string;
};

/**
 * What a link targets: a page by its route, e.g. `components/button/usage` with `#do`, a file the site serves by its
 * path, e.g. `assets/compulsory-statement.txt`, or a document a page brings along.
 */
export type LinkTarget =
  | { kind: 'page'; route: string; hash: string; page?: Page; document?: undefined }
  | { kind: 'file'; route: string; hash: string; page?: undefined; document?: undefined }
  | { kind: 'document'; document: PageDocument; hash: string; route?: undefined; page?: undefined };

/**
 * Where a link is: the page, the framework the file being written is for (none for the one file of a page that
 * renders the same for every framework) and, for a link within a document the page brings along, that document.
 */
export type LinkSource = { page: Page; framework?: Framework; document?: PageDocument };

export type LinkResolver = (target: LinkTarget, source: LinkSource) => string;

/** A site from every route that can be linked and the pages collected for Markdown. */
export const createSite = (
  routes: readonly string[],
  pages: readonly Page[],
  { files = [], headingAnchor = slug }: SiteOptions = {}
): Site => {
  const routeSet: ReadonlySet<string> = new Set(routes);
  const fileSet: ReadonlySet<string> = new Set(files);
  const documents = new Map<string, PageDocument>();
  for (const page of pages) {
    for (const document of page.documents) {
      const link = documentLink(document);
      if (documents.has(link)) {
        throw new Error(`${page.file}: the document "${document.kind}/${document.id}" is brought along by two pages.`);
      }
      documents.set(link, document);
    }
  }

  return {
    hasRoute: (route) => routeSet.has(route),
    hasFile: (path) => fileSet.has(path),
    pages: new Map(pages.map((page) => [page.route, page])),
    documentOf: (link) => documents.get(link),
    anchorsOf: (content) => {
      const anchors = new Set<string>();
      for (const tree of 'trees' in content ? Object.values(content.trees) : [content.tree]) {
        for (const node of tree?.children ?? []) {
          forEachHeading(node, (heading) => anchors.add(headingAnchor(toText(heading))));
        }
      }
      return anchors;
    },
  };
};

/**
 * The documents a page brings along, from all its renderings: each once, as a document is the same for every
 * framework, and for every place of the page that brings it along.
 */
const mergeDocuments = (file: string, rendered: readonly PageDocument[]): PageDocument[] => {
  const documents = new Map<string, PageDocument>();
  for (const document of rendered) {
    const link = documentLink(document);
    const known = documents.get(link);
    if (!known) {
      documents.set(link, document);
    } else if (serializeMarkdown(known.tree) !== serializeMarkdown(document.tree)) {
      throw new Error(
        `${file}: the document "${document.kind}/${document.id}" differs between its renderings; ` +
          'a document is the same for every framework.'
      );
    }
  }
  return [...documents.values()];
};

/** What the pages are rendered for: the frameworks and the examples an output writes as files of their own. */
/** Fails for a page written for a framework that doesn't exist, which no output would ever write. */
export const assertFramework = ({ file, framework }: PageSource): void => {
  if (framework !== undefined && !isFramework(framework)) {
    throw new Error(`${file}: \`framework\` must be one of ${FRAMEWORKS.join(', ')}.`);
  }
};

export type CollectOptions = Pick<MarkdownOptions, 'version' | 'exampleFiles'> & {
  /** The frameworks to render each page for; all of them by default. A page written for one is rendered for that one. */
  frameworks?: readonly Framework[];
};

/**
 * Imports and renders each page for every framework: the framework is a parameter of the rendering, not a kind of
 * page. Rendering is cheap once a page is compiled, so whether a page depends on the framework is found by comparing
 * the results (`differs`). Only a page written for one framework names it, and is rendered for that one alone.
 */
export const collectPages = async (
  sources: readonly PageSource[],
  { version, exampleFiles, frameworks: outputFrameworks = FRAMEWORKS }: CollectOptions = {}
): Promise<Page[]> => {
  const pages: Page[] = [];
  for (const source of sources) {
    assertFramework(source);
    const mdxModule = await importMdx(source.file);
    const page = { route: source.route, title: pageTitle(source) };
    const frameworks = source.framework === undefined ? [...outputFrameworks] : [source.framework];
    const rendered = frameworks.map((framework) =>
      renderMdxModule(source.file, mdxModule, { framework, version, page, exampleFiles })
    );
    const [first, ...rest] = rendered.map(({ tree }) => serializeMarkdown(tree));
    pages.push({
      ...source,
      metadata: mdxModule.metadata ?? {},
      frameworks,
      differs: rest.some((markdown) => markdown !== first),
      trees: Object.fromEntries(frameworks.map((framework, index) => [framework, rendered[index].tree])),
      documents: mergeDocuments(
        source.file,
        rendered.flatMap(({ documents }) => documents)
      ),
    });
  }
  return pages;
};

const ROOT_RELATIVE = /^\/(?!\/)/;

const parseLink = (url: string): { route: string; hash: string } => {
  const [pathAndQuery, hash] = url.split('#');
  return {
    route: pathAndQuery.split('?')[0].replace(/^\/+|\/+$/g, ''),
    hash: hash === undefined ? '' : `#${hash}`,
  };
};

const forEachHeading = (node: Nodes, visit: (node: Nodes) => void): void => {
  if (node.type === 'heading') {
    visit(node);
  } else if ('children' in node) {
    for (const child of node.children) {
      forEachHeading(child, visit);
    }
  }
};

const forEachLink = (node: Nodes, visit: (node: { url: string }) => void): void => {
  if (node.type === 'link' || node.type === 'definition' || node.type === 'image') {
    visit(node);
  }
  if ('children' in node) {
    for (const child of node.children) {
      forEachLink(child, visit);
    }
  }
};

/** A page's title: its sitemap page's, followed by the tab's, e.g. `React: Getting Started`. */
export const pageTitle = ({ place }: Pick<Page, 'place'>): string =>
  place.tab ? `${place.sitemapPage.title}: ${place.tab}` : place.sitemapPage.title;

/** A path below the root that names a file, e.g. `assets/stackblitz-fork.png`: routes have no file extension. */
const FILE = /\.[a-z\d]+$/i;

/**
 * A tree of a page or of a document for one destination, with each Storefront route, file and document in its links
 * resolved. Fails for a link to a route that does not exist, to a file the site doesn't serve, to a document no page
 * brings along, to an anchor that isn't a heading of its target (where the target's headings are known: it has
 * Markdown) and for a relative path, so a renamed or removed page, heading or file cannot leave broken links behind.
 */
const resolveTree = (tree: Root, source: LinkSource, site: Site, resolve: LinkResolver): Root => {
  const { page, document } = source;
  const resolved = structuredClone(tree);
  const broken: string[] = [];
  const hasAnchor = (target: Page | PageDocument, hash: string): boolean =>
    !hash || site.anchorsOf(target).has(decodeURIComponent(hash.slice(1)));

  forEachLink(resolved, (node) => {
    if (node.url.startsWith('#')) {
      if (!hasAnchor(document ?? page, node.url)) {
        broken.push(`${node.url} (no such heading)`);
      }
      return;
    }
    if (isDocumentLink(node.url)) {
      const [link, anchor] = node.url.split('#');
      const hash = anchor === undefined ? '' : `#${anchor}`;
      const target = site.documentOf(link);
      if (!target) {
        broken.push(`${node.url} (no such document)`);
      } else if (!hasAnchor(target, hash)) {
        broken.push(`${node.url} (no such heading)`);
      } else {
        node.url = resolve({ kind: 'document', document: target, hash }, source);
      }
      return;
    }
    if (/^[a-z][a-z\d+.-]*:/i.test(node.url) || node.url.startsWith('//')) {
      return;
    }
    if (!ROOT_RELATIVE.test(node.url)) {
      broken.push(`${node.url} (relative; write routes and files from the root, e.g. /assets/…)`);
      return;
    }
    const { route, hash } = parseLink(node.url);
    if (FILE.test(route)) {
      if (!site.hasFile(route)) {
        broken.push(`${node.url} (no such file)`);
        return;
      }
      node.url = resolve({ kind: 'file', route, hash }, source);
      return;
    }
    if (!site.hasRoute(route)) {
      broken.push(`${node.url} (no such route)`);
      return;
    }
    const target = site.pages.get(route);
    if (target && !hasAnchor(target, hash)) {
      broken.push(`${node.url} (no such heading)`);
      return;
    }
    node.url = resolve({ kind: 'page', route, hash, page: target }, source);
  });

  if (broken.length > 0) {
    const name = document ? `${page.file}: document "${document.kind}/${document.id}"` : page.file;
    throw new Error(`${name}: broken links: ${broken.join(', ')}`);
  }
  return resolved;
};

/**
 * A page's tree for one destination; see `resolveTree`.
 *
 * @param framework the rendering to write; none for the one file of a page that renders the same for every framework.
 */
const resolveLinks = (page: Page, framework: Framework | undefined, site: Site, resolve: LinkResolver): Root => {
  const tree = page.trees[framework ?? page.frameworks[0]];
  if (!tree) {
    throw new Error(`${page.file}: has no ${framework} variant.`);
  }
  return resolveTree(tree, { page, framework }, site, resolve);
};

/** Serializes a page for one destination; see `resolveTree`. */
export const pageToMarkdown = (
  page: Page,
  framework: Framework | undefined,
  site: Site,
  resolve: LinkResolver
): string => serializeMarkdown(resolveLinks(page, framework, site, resolve));

/** Serializes a document a page brings along for one destination; see `resolveTree`. */
export const documentToMarkdown = (page: Page, document: PageDocument, site: Site, resolve: LinkResolver): string =>
  serializeMarkdown(resolveTree(document.tree, { page, document }, site, resolve));
