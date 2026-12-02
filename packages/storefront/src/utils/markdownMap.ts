import {
  htmlLink,
  type LinkResolver,
  mapLinks,
  type OutputMap,
  type Page,
} from '@porsche-design-system/docs-components/markdown';

/**
 * The structure of the Storefront's Markdown mirrors its HTML pages: each tab next to its HTML
 * (`developing/react/getting-started.md`), one file per framework for a tab that differs per framework
 * (`components/button/usage.react.md`), whose plain `.md` is then the index of those files. Routes that only redirect,
 * such as a page with tabs (`components/button`), get no file; `llms.txt` lists the pages and names their tabs.
 */
export const markdownMap: OutputMap = {
  locate: (page, framework) => ({
    file: page.kind === 'switchable' && framework ? `${page.route}.${framework}.md` : `${page.route}.md`,
  }),
};

/**
 * Links within the Storefront's Markdown, absolute, so they work where the Markdown is read without its URL: to the
 * Markdown of the same deployment, or to the HTML page of a route without Markdown. A route that redirects, such as a
 * category or a page with tabs, is linked where it leads, as in HTML.
 *
 * @param baseUrl the deployment, e.g. `https://designsystem.porsche.com/pr-4777`.
 * @param landingOf the page with Markdown a redirecting route leads to, if it has one.
 */
export const markdownLinks = (baseUrl: string, landingOf: (route: string) => Page | undefined): LinkResolver => {
  const resolve: LinkResolver = mapLinks({
    map: markdownMap,
    href: (file) => `${baseUrl}/${file}`,
    fallback: (target, source) => {
      if (target.kind === 'file') {
        return `${baseUrl}/${target.route}`;
      }
      const landing = landingOf(target.route);
      return landing
        ? resolve({ ...target, route: landing.route, page: landing }, source)
        : `${htmlLink(baseUrl, target.route)}${target.hash}`;
    },
  });
  return resolve;
};
