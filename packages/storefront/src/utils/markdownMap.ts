import { htmlLink, type LinkResolver, mapLinks, type OutputMap } from '@porsche-design-system/docs-components/markdown';

/**
 * The structure of the Storefront's Markdown, derived from the sitemap: each tab next to its HTML
 * (`developing/react/getting-started.md`), one file per framework for a tab that differs per framework
 * (`components/button/usage.react.md`), whose plain `.md` is then the index of those files. A page with tabs gets an
 * index of them at its own route (`components/button.md`), and `llms.txt` lists the pages.
 */
export const markdownMap: OutputMap = {
  locate: (page, framework) => ({
    file: page.kind === 'switchable' && framework ? `${page.route}.${framework}.md` : `${page.route}.md`,
  }),
};

/** Where the index of a page with tabs lands: `components/button` → `components/button.md`. */
export const pageIndexFile = (sitemapPageRoute: string): string => `${sitemapPageRoute}.md`;

/**
 * Links within the Storefront's Markdown, absolute, so they work where the Markdown is read without its URL: to the
 * Markdown of the same deployment, to the index of a page with tabs, or to the HTML page of a route without Markdown.
 *
 * @param baseUrl the deployment, e.g. `https://designsystem.porsche.com/pr-4777`.
 * @param pageIndexes the routes of the pages with tabs that have an index.
 */
export const markdownLinks = (baseUrl: string, pageIndexes: ReadonlySet<string>): LinkResolver =>
  mapLinks({
    map: markdownMap,
    href: (file) => `${baseUrl}/${file}`,
    fallback: ({ kind, route, hash }) => {
      if (kind === 'file') {
        return `${baseUrl}/${route}`;
      }
      return pageIndexes.has(route)
        ? `${baseUrl}/${pageIndexFile(route)}${hash}`
        : `${htmlLink(baseUrl, route)}${hash}`;
    },
  });
