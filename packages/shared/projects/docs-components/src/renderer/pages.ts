import fs from 'node:fs';
import path from 'node:path';
import { FRAMEWORKS, type Framework, isFramework } from '@porsche-design-system/shared/models';
import { slug } from 'github-slugger';
import type { Nodes, Root } from 'mdast';
import { toString as toText } from 'mdast-util-to-string';
import type { MarkdownOptions } from './define';
import { importMdx, type PageMetadata, renderMdxModule } from './mdx';
import { serializeMarkdown } from './render';

/**
 * Collects pages into a manifest and turns them into Markdown for a destination. Rendering keeps the Storefront's
 * routes in every link; they are resolved here, once every page is known, because where a link points depends on its
 * target: whether it has Markdown, and whether that differs per framework.
 */

/** A route of the Storefront without slashes (`developing/react/getting-started`) and the file it is rendered from. */
export type RouteSource = { route: string; file: string };

/**
 * Where a page sits in the Storefront's tree (`src/sitemap.ts`), which every output derives its structure from.
 * - `category`: the top-level section, e.g. Developing, which groups the pages in `llms.txt`.
 * - `sitemapPage`: the sitemap page, e.g. React; for a tab, the page it belongs to.
 * - `tab`: the tab's title within that page; none for a page without tabs.
 */
export type PagePlace = {
  category: { route: string; title: string; description?: string };
  sitemapPage: { route: string; title: string };
  tab?: string;
};

/**
 * A page written as Markdown: its route, its source file, its place in the tree and, for a page written for one
 * framework, that framework (`framework` on its sitemap page).
 */
export type PageSource = RouteSource & { place: PagePlace; framework?: Framework };

/**
 * - `specific`: written for one framework, which its source names.
 * - `independent`: renders the same for every framework.
 * - `switchable`: renders differently per framework, so it has one variant each.
 */
export type PageKind = 'specific' | 'independent' | 'switchable';

export type Page = PageSource & {
  metadata: PageMetadata;
  kind: PageKind;
  /** The frameworks the page applies to: its own when specific, all of them otherwise. */
  frameworks: Framework[];
  trees: Partial<Record<Framework, Root>>;
};

/** Every route of the Storefront, the pages among them that have Markdown, and the files it serves. */
export type Site = {
  hasRoute: (route: string) => boolean;
  /** Whether the site serves a file at this path, e.g. `assets/compulsory-statement.txt`. */
  hasFile: (path: string) => boolean;
  pages: ReadonlyMap<string, Page>;
  /** The anchors of a page's headings, in every variant. */
  anchorsOf: (page: Page) => ReadonlySet<string>;
};

export type SiteOptions = {
  /** The files the site serves, by their path without a leading slash, e.g. `assets/stackblitz-fork.png`. */
  files?: Iterable<string>;
  /** The anchor of a heading, as the HTML pages generate it; GitHub's slugs by default. */
  headingAnchor?: (heading: string) => string;
};

/**
 * What a root-relative link targets: a page by its route, e.g. `components/button/usage` with `#do`, or a file the site
 * serves by its path, e.g. `assets/compulsory-statement.txt`.
 */
export type LinkTarget =
  | { kind: 'page'; route: string; hash: string; page?: Page }
  | { kind: 'file'; route: string; hash: string; page?: undefined };

/** The page a link is in, and the framework of the file being written; none for the one file of an independent page. */
export type LinkSource = { page: Page; framework?: Framework };

export type LinkResolver = (target: LinkTarget, source: LinkSource) => string;

const PAGE_FILE = /^page\.(mdx|tsx|ts|jsx|js)$/;
const ROUTE_GROUP = /^\(.*\)$/;
const DYNAMIC_SEGMENT = /^\[.+\]$/;

/**
 * Every page of a Next.js app directory. Route groups like `(main)` are not part of the route, so
 * `app/(main)/developing/react/getting-started/page.mdx` is `developing/react/getting-started`.
 */
export const findPages = (appDir: string): RouteSource[] =>
  fs
    .readdirSync(appDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && PAGE_FILE.test(entry.name))
    .map((entry) => ({
      route: path
        .relative(appDir, entry.parentPath)
        .split(path.sep)
        .filter((segment) => segment && !ROUTE_GROUP.test(segment))
        .join('/'),
      file: path.join(entry.parentPath, entry.name),
    }))
    .sort((a, b) => a.route.localeCompare(b.route));

/** A site from every route of the app and the pages collected for Markdown. Dynamic segments match any segment. */
export const createSite = (
  routes: readonly string[],
  pages: readonly Page[],
  { files = [], headingAnchor = slug }: SiteOptions = {}
): Site => {
  const fileSet: ReadonlySet<string> = new Set(files);
  const staticRoutes = new Set(routes.filter((route) => !route.split('/').some((s) => DYNAMIC_SEGMENT.test(s))));
  const dynamicRoutes = routes
    .filter((route) => !staticRoutes.has(route))
    .map((route) => route.split('/').map((segment) => (DYNAMIC_SEGMENT.test(segment) ? null : segment)));

  return {
    hasRoute: (route) =>
      staticRoutes.has(route) ||
      dynamicRoutes.some((pattern) => {
        const segments = route.split('/');
        return segments.length === pattern.length && pattern.every((s, i) => s === null || s === segments[i]);
      }),
    hasFile: (path) => fileSet.has(path),
    pages: new Map(pages.map((page) => [page.route, page])),
    anchorsOf: (page) => {
      const anchors = new Set<string>();
      for (const tree of Object.values(page.trees)) {
        for (const node of tree?.children ?? []) {
          forEachHeading(node, (heading) => anchors.add(headingAnchor(toText(heading))));
        }
      }
      return anchors;
    },
  };
};

/**
 * Imports and renders each page for every framework it applies to. Rendering is cheap once a page is compiled, so
 * whether a page depends on the framework is found by comparing the results; only a page written for one framework
 * names it.
 */
export const collectPages = async (
  sources: readonly PageSource[],
  { version }: Pick<MarkdownOptions, 'version'> = {}
): Promise<Page[]> => {
  const pages: Page[] = [];
  for (const source of sources) {
    const mdxModule = await importMdx(source.file);
    const metadata = mdxModule.metadata ?? {};

    if (source.framework !== undefined) {
      if (!isFramework(source.framework)) {
        throw new Error(`${source.file}: \`framework\` must be one of ${FRAMEWORKS.join(', ')}.`);
      }
      const { framework } = source;
      const trees = { [framework]: renderMdxModule(source.file, mdxModule, { framework, version }) };
      pages.push({ ...source, metadata, kind: 'specific', frameworks: [framework], trees });
      continue;
    }

    const trees = Object.fromEntries(
      FRAMEWORKS.map((framework) => [framework, renderMdxModule(source.file, mdxModule, { framework, version })])
    ) as Record<Framework, Root>;
    const [first, ...rest] = FRAMEWORKS.map((framework) => serializeMarkdown(trees[framework]));
    const kind = rest.every((markdown) => markdown === first) ? 'independent' : 'switchable';
    pages.push({ ...source, metadata, kind, frameworks: [...FRAMEWORKS], trees });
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
export const pageTitle = ({ place }: Page): string =>
  place.tab ? `${place.sitemapPage.title}: ${place.tab}` : place.sitemapPage.title;

/** A path below the root that names a file, e.g. `assets/stackblitz-fork.png`: routes have no file extension. */
const FILE = /\.[a-z\d]+$/i;

/**
 * A page's tree for one destination, with each Storefront route and file in its links resolved. Fails for a link to a
 * route that does not exist, to a file the site doesn't serve, to an anchor that isn't a heading of its target (where the
 * target's headings are known: it has Markdown) and for a relative path, so a renamed or removed page, heading or file
 * cannot leave broken links behind.
 *
 * @param framework the variant to write; none for the one file of an independent page.
 */
export const resolveLinks = (page: Page, framework: Framework | undefined, site: Site, resolve: LinkResolver): Root => {
  const tree = page.trees[framework ?? page.frameworks[0]];
  if (!tree) {
    throw new Error(`${page.file}: has no ${framework} variant.`);
  }
  const resolved = structuredClone(tree);
  const broken: string[] = [];
  const hasAnchor = (target: Page, hash: string): boolean =>
    !hash || site.anchorsOf(target).has(decodeURIComponent(hash.slice(1)));

  forEachLink(resolved, (node) => {
    if (node.url.startsWith('#')) {
      if (!hasAnchor(page, node.url)) {
        broken.push(`${node.url} (no such heading)`);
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
      node.url = resolve({ kind: 'file', route, hash }, { page, framework });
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
    node.url = resolve({ kind: 'page', route, hash, page: target }, { page, framework });
  });

  if (broken.length > 0) {
    throw new Error(`${page.file}: broken links: ${broken.join(', ')}`);
  }
  return resolved;
};

/** Serializes a page for one destination; see `resolveLinks`. */
export const pageToMarkdown = (
  page: Page,
  framework: Framework | undefined,
  site: Site,
  resolve: LinkResolver
): string => serializeMarkdown(resolveLinks(page, framework, site, resolve));
