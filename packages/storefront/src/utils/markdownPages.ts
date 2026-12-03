import fs from 'node:fs';
import path from 'node:path';
import type { PageSource } from '@porsche-design-system/docs-components/markdown';
import { type Category, getLandingPath, getPath, ROUTES_WITHOUT_SITEMAP_ENTRY, sitemap } from '../sitemap';

/**
 * The Storefront's tree (`src/sitemap.ts`) is the one structure its Markdown derives from: a page or tab flagged with
 * `markdown: true` is written as Markdown next to its HTML (`scripts/buildMarkdown.ts`, see
 * `docs/docs-components-design.md`).
 */

/** Where the pages of the sitemap live: `developing/react/getting-started` → `app/(main)/developing/react/getting-started/`. */
const PAGES_DIR = path.resolve(import.meta.dirname, '../app/(main)');
const PUBLIC_DIR = path.resolve(import.meta.dirname, '../../public');

/** `/developing/react` → `developing/react`, a route as `@porsche-design-system/docs-components` writes it. */
const toRoute = (sitemapPath: string): string => sitemapPath.replace(/^\/+|\/+$/g, '');

/**
 * From the sitemap: every route of the Storefront, to check links against, the flagged pages in sitemap order, and
 * where each route that redirects leads: a category to its first page's first tab, a page with tabs to its first tab.
 */
export const getStorefrontPages = (): {
  routes: string[];
  markdownPages: PageSource[];
  landingRoutes: ReadonlyMap<string, string>;
} => {
  const routes: string[] = ROUTES_WITHOUT_SITEMAP_ENTRY.map(toRoute);
  const markdownPages: PageSource[] = [];
  const landingRoutes = new Map<string, string>();

  for (const [categoryKey, category] of Object.entries(sitemap as Record<string, Category>)) {
    routes.push(toRoute(getPath(categoryKey)));
    landingRoutes.set(toRoute(getPath(categoryKey)), toRoute(getLandingPath(categoryKey)));
    for (const [pageKey, page] of Object.entries(category.pages)) {
      routes.push(toRoute(getPath(categoryKey, pageKey)));
      if (page.tabs) {
        landingRoutes.set(toRoute(getPath(categoryKey, pageKey)), toRoute(getLandingPath(categoryKey, pageKey)));
        routes.push(...Object.keys(page.tabs).map((tabKey) => toRoute(getPath(categoryKey, pageKey, tabKey))));
      }
      const flagged = page.tabs
        ? Object.entries(page.tabs).flatMap(([tabKey, tab]) => (tab.markdown ? [{ tabKey, tab: tab.name }] : []))
        : page.markdown
          ? [{ tabKey: undefined, tab: undefined }]
          : [];

      for (const { tabKey, tab } of flagged) {
        const route = toRoute(getPath(categoryKey, pageKey, tabKey));
        const file = path.join(PAGES_DIR, route, 'page.mdx');
        if (!fs.existsSync(file)) {
          throw new Error(`[storefront] /${route} is flagged for Markdown in the sitemap but has no page.mdx`);
        }
        markdownPages.push({
          route,
          file,
          framework: page.framework,
          place: {
            category: { route: toRoute(getPath(categoryKey)), title: category.name, description: category.description },
            sitemapPage: { route: toRoute(getPath(categoryKey, pageKey)), title: page.name },
            tab,
          },
        });
      }
    }
  }

  return { routes, markdownPages, landingRoutes };
};

/** The files `build:markdown` writes at the root of the export, which pages may link like the files in `public/`. */
export const BUILT_FILES = ['llms.txt'] as const;

/** Every file in `public/`, by its path below it: `assets/pds-architecture.png`. */
export const getPublicFiles = (): string[] =>
  fs
    .readdirSync(PUBLIC_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(PUBLIC_DIR, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
