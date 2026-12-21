import fs from 'node:fs';
import path from 'node:path';
import type { PagePlace, PageSource } from '@porsche-design-system/docs-components/markdown';
import { getComponentStatus } from '@porsche-design-system/docs-components/structure/ComponentStatus/contract';
import {
  type Category,
  type DocsRoute,
  getLandingPath,
  getPath,
  ROUTES_WITHOUT_SITEMAP_ENTRY,
  sitemap,
} from '../sitemap';

/**
 * The Storefront's tree (`src/sitemap.ts`) is the one structure its Markdown derives from: every page and tab is
 * written as Markdown next to its HTML (`scripts/buildMarkdown.ts`), but a page whose Markdown is published elsewhere
 * (`LINKED_PAGES`) and one that opts out in the sitemap (`markdown: false`).
 */

/** Where the pages of the sitemap live: `developing/react/getting-started` → `app/(main)/developing/react/getting-started/`. */
const PAGES_DIR = path.resolve(import.meta.dirname, '../app/(main)');
const PUBLIC_DIR = path.resolve(import.meta.dirname, '../../public');

/** `/developing/react` → `developing/react`, a route as `@porsche-design-system/docs-components` writes it. */
const toRoute = (sitemapPath: string): string => sitemapPath.replace(/^\/+|\/+$/g, '');

type RouteWithoutSitemapEntry = (typeof ROUTES_WITHOUT_SITEMAP_ENTRY)[number] extends `/${infer R}` ? R : never;

/** The last section of `llms.txt`, which the llms.txt proposal keeps for what an agent can skip for a shorter context. */
const OPTIONAL_CATEGORY = {
  route: '',
  title: 'Optional',
  description: 'The license and the accessibility statement, which an agent rarely needs.',
};

/** The pages outside the sitemap that have Markdown, with their titles; `llms.txt` lists them under `Optional`. */
export const OPTIONAL_PAGES = {
  license: 'License',
  'accessibility-statement': 'Accessibility Statement',
} as const satisfies Partial<Record<RouteWithoutSitemapEntry, string>>;

/** A sitemap page whose Markdown is published elsewhere: `llms.txt` links it there, in its place in the sitemap. */
export type LinkedPage = { place: PagePlace; url: string; description: string };

/**
 * The sitemap pages whose Markdown is published elsewhere: the changelog, at about 270,000 characters too long for one
 * file of the Storefront. The `CHANGELOG.md` on `main` lists every release, those after the version described too.
 */
const LINKED_PAGES: Partial<Record<DocsRoute extends `/${infer R}` ? R : never, Omit<LinkedPage, 'place'>>> = {
  'news/changelog': {
    url: 'https://github.com/porsche-design-system/porsche-design-system/blob/main/packages/components/CHANGELOG.md',
    description:
      'What every release added, changed, fixed, deprecated and removed, newest first: the `CHANGELOG.md` on GitHub.',
  },
};

/**
 * From the sitemap: every route of the Storefront, to check links against, its pages and tabs in sitemap order, then the
 * optional pages, the pages linked elsewhere, the sitemap pages in their order, and where each route that redirects
 * leads: a category to its first page's first tab, a page with tabs to its first tab.
 */
export const getStorefrontPages = (): {
  routes: string[];
  markdownPages: PageSource[];
  linkedPages: LinkedPage[];
  sitemapPages: string[];
  landingRoutes: ReadonlyMap<string, string>;
} => {
  const routes: string[] = ROUTES_WITHOUT_SITEMAP_ENTRY.map(toRoute);
  const markdownPages: PageSource[] = [];
  const linkedPages: LinkedPage[] = [];
  const sitemapPages: string[] = [];
  const landingRoutes = new Map<string, string>();

  for (const [categoryKey, category] of Object.entries(sitemap as Record<string, Category>)) {
    routes.push(toRoute(getPath(categoryKey)));
    landingRoutes.set(toRoute(getPath(categoryKey)), toRoute(getLandingPath(categoryKey)));
    for (const [pageKey, page] of Object.entries(category.pages)) {
      const pageRoute = toRoute(getPath(categoryKey, pageKey));
      const categoryPlace = {
        route: toRoute(getPath(categoryKey)),
        title: category.name,
        description: category.description,
      };
      routes.push(pageRoute);
      sitemapPages.push(pageRoute);
      const linked = LINKED_PAGES[pageRoute as keyof typeof LINKED_PAGES];
      if (linked) {
        linkedPages.push({
          ...linked,
          place: { category: categoryPlace, sitemapPage: { route: pageRoute, title: page.name } },
        });
      }
      if (page.tabs) {
        landingRoutes.set(toRoute(getPath(categoryKey, pageKey)), toRoute(getLandingPath(categoryKey, pageKey)));
        routes.push(...Object.keys(page.tabs).map((tabKey) => toRoute(getPath(categoryKey, pageKey, tabKey))));
      }
      if (linked) {
        continue;
      }
      const leaves = page.tabs
        ? Object.entries(page.tabs).flatMap(([tabKey, tab]) =>
            tab.markdown === false ? [] : [{ tabKey, tab: tab.name }]
          )
        : page.markdown === false
          ? []
          : [{ tabKey: undefined, tab: undefined }];

      for (const { tabKey, tab } of leaves) {
        const route = toRoute(getPath(categoryKey, pageKey, tabKey));
        const file = path.join(PAGES_DIR, route, 'page.mdx');
        if (!fs.existsSync(file)) {
          throw new Error(`[storefront] /${route} of the sitemap has no page.mdx to write as Markdown`);
        }
        markdownPages.push({
          route,
          file,
          framework: page.framework,
          place: {
            category: categoryPlace,
            // A component that is deprecated or experimental says so in the index, before its pages are fetched.
            sitemapPage: {
              route: pageRoute,
              title: page.name,
              status: page.tagName && getComponentStatus(page.tagName),
            },
            tab,
          },
        });
      }
    }
  }

  for (const [route, title] of Object.entries(OPTIONAL_PAGES)) {
    markdownPages.push({
      route,
      file: path.join(PAGES_DIR, route, 'page.mdx'),
      place: { category: OPTIONAL_CATEGORY, sitemapPage: { route, title } },
    });
  }

  return { routes, markdownPages, linkedPages, sitemapPages, landingRoutes };
};

/** The files `build:markdown` writes at the root of the export, which pages may link like the files in `public/`. */
export const BUILT_FILES = ['llms.txt'] as const;

/** Every file in `public/`, by its path below it: `assets/pds-architecture.png`. */
export const getPublicFiles = (): string[] =>
  fs
    .readdirSync(PUBLIC_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(PUBLIC_DIR, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
