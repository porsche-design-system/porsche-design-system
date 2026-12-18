import fs from 'node:fs';
import path from 'node:path';
import type { OutputSources, PageSource } from '@porsche-design-system/docs-components/markdown';
import { getComponentStatus } from '@porsche-design-system/docs-components/structure/ComponentStatus/contract';
import { pageExamples } from '@porsche-design-system/examples-pages';
import { type Category, getLandingPath, getPath, ROUTES_WITHOUT_SITEMAP_ENTRY, sitemap } from '../sitemap';

/**
 * The Storefront's tree (`src/sitemap.ts`) as the pages an output is written from: every page and tab with its source,
 * in sitemap order. Which of them an output writes, and where, is up to its definition (`src/outputs/`).
 */

/** Where the pages of the sitemap live: `developing/react/getting-started` → `app/(main)/developing/react/getting-started/`. */
const PAGES_DIR = path.resolve(import.meta.dirname, '../app/(main)');
const PUBLIC_DIR = path.resolve(import.meta.dirname, '../../public');

/** `/developing/react` → `developing/react`, a route as `@porsche-design-system/docs-components` writes it. */
const toRoute = (sitemapPath: string): string => sitemapPath.replace(/^\/+|\/+$/g, '');

/** The source of the page at a route: `license` → `app/(main)/license/page.mdx`. */
export const pageFile = (route: string): string => path.join(PAGES_DIR, route, 'page.mdx');

/**
 * From the sitemap: its pages and tabs in its order, every route of the Storefront, to check links against, and where
 * each route that only redirects leads: a category to its first page's first tab, a page with tabs to its first tab.
 */
export const getSitemapSources = (): Pick<OutputSources, 'pages' | 'routes' | 'redirects'> => {
  const routes: string[] = ROUTES_WITHOUT_SITEMAP_ENTRY.map(toRoute);
  const pages: PageSource[] = [];
  const redirects = new Map<string, string>();

  for (const [categoryKey, category] of Object.entries(sitemap as Record<string, Category>)) {
    const categoryRoute = toRoute(getPath(categoryKey));
    routes.push(categoryRoute);
    redirects.set(categoryRoute, toRoute(getLandingPath(categoryKey)));
    for (const [pageKey, page] of Object.entries(category.pages)) {
      const pageRoute = toRoute(getPath(categoryKey, pageKey));
      routes.push(pageRoute);
      if (page.tabs) {
        redirects.set(pageRoute, toRoute(getLandingPath(categoryKey, pageKey)));
        routes.push(...Object.keys(page.tabs).map((tabKey) => toRoute(getPath(categoryKey, pageKey, tabKey))));
      }
      const leaves = page.tabs
        ? Object.entries(page.tabs).map(([tabKey, tab]) => ({ tabKey, tab: tab.name }))
        : [{ tabKey: undefined, tab: undefined }];

      for (const { tabKey, tab } of leaves) {
        const route = toRoute(getPath(categoryKey, pageKey, tabKey));
        pages.push({
          route,
          file: pageFile(route),
          framework: page.framework,
          place: {
            category: { route: categoryRoute, title: category.name, description: category.description },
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

  return { pages, routes, redirects };
};

/** Every file in `public/`, by its path below it: `assets/pds-architecture.png`. */
export const getPublicFiles = (): string[] =>
  fs
    .readdirSync(PUBLIC_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(PUBLIC_DIR, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));

/**
 * The built page of every pattern and template, by its path: `examples/patterns/header/overlay/index.html`. The
 * Storefront's `prebuild` copies them into `public/`, once the wrappers are built. An output that is written before
 * that, as a skill is, takes the pages the Storefront will serve from the catalogue of the examples instead.
 */
export const getExamplePages = (): string[] => Object.values(pageExamples).map(({ url }) => url.replace(/^\//, ''));
