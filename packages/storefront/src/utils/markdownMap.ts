import type { LinkResolver, Page } from '@porsche-design-system/docs-components/markdown';
import type { Framework } from '@porsche-design-system/shared/models';

/**
 * The Storefront's Markdown mirrors its HTML pages: each page next to its HTML (`developing/react/getting-started.md`),
 * and for a page that differs per framework one file per framework (`components/button/usage.react.md`), whose plain
 * `.md` is then the index of those files. Routes that only redirect, such as a page with tabs (`components/button`),
 * get no file; `llms.txt` lists the pages and names their tabs.
 *
 * @param framework the variant; none for the plain `.md` of a page.
 */
export const markdownFile = (page: Page, framework?: Framework): string =>
  page.kind === 'switchable' && framework ? `${page.route}.${framework}.md` : `${page.route}.md`;

/** The HTML page of a route below a deployment's base path: `/pr-4777/partials/introduction/`. */
export const htmlLink = (prefix: string, route: string): string => `${prefix}/${route ? `${route}/` : ''}`;

/**
 * What `DocsLink` is to the HTML, for the Markdown: turns a route into an absolute URL, so a link works where the
 * Markdown is read without its URL. A page with Markdown is linked at its file, in the framework being written where it
 * differs per framework; a route that redirects, such as a page with tabs, where it leads; anything else at its HTML
 * page. An anchor within the same file stays an anchor.
 *
 * @param baseUrl the deployment, e.g. `https://designsystem.porsche.com/pr-4777`.
 * @param landingOf the page with Markdown a redirecting route leads to, if it has one.
 */
export const markdownLinks =
  (baseUrl: string, landingOf: (route: string) => Page | undefined): LinkResolver =>
  ({ kind, route, hash, page }, source) => {
    if (kind === 'file') {
      return `${baseUrl}/${route}`;
    }
    const target = page ?? landingOf(route);
    if (!target) {
      return `${htmlLink(baseUrl, route)}${hash}`;
    }
    const file = markdownFile(target, source.framework);
    return hash && file === markdownFile(source.page, source.framework) ? hash : `${baseUrl}/${file}${hash}`;
  };

/**
 * The line of a sitemap page in `llms.txt`: its name, linking its first tab, its description and the keys of its tabs,
 * which are their paths. A tab or page that differs per framework is marked, so an agent knows where
 * `<route>.<framework>.md` exists.
 *
 * @example
 * - [Select](…/components/select/configurator.md): … Tabs: `configurator` (per framework), `usage`, `api`.
 */
export const llmsTxtEntry = (baseUrl: string, title: string, sitemapRoute: string, pages: readonly Page[]): string => {
  const [first] = pages;
  const perFramework = (page: Page): string => (page.kind === 'switchable' ? ' (per framework)' : '');
  const notes = [
    first.metadata.description,
    first.place.tab
      ? `Tabs: ${pages.map((tab) => `\`${tab.route.slice(sitemapRoute.length + 1)}\`${perFramework(tab)}`).join(', ')}.`
      : first.kind === 'switchable'
        ? 'Per framework.'
        : undefined,
  ].filter(Boolean);
  return `- [${title}](${baseUrl}/${markdownFile(first)})${notes.length > 0 ? `: ${notes.join(' ')}` : ''}`;
};
