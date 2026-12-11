import type {
  LinkResolver,
  Page,
  PageDocument,
  PageDocumentKind,
} from '@porsche-design-system/docs-components/markdown';
import type { Framework } from '@porsche-design-system/shared/models';

/**
 * The Storefront's Markdown mirrors its HTML pages: each page next to its HTML (`developing/react/getting-started.md`),
 * and for a page that differs per framework one file per framework (`components/button/usage.react.md`), whose plain
 * `.md` is then the index of those files. Routes that only redirect, such as a page with tabs (`components/button`),
 * get no file; `llms.txt` lists the pages and names their tabs. What the Markdown places differently from the HTML is
 * named here: the documents pages bring along (`DOCUMENT_FILES`).
 *
 * @param framework the variant; none for the plain `.md` of a page.
 */
export const markdownFile = (page: Page, framework?: Framework): string =>
  page.kind === 'switchable' && framework ? `${page.route}.${framework}.md` : `${page.route}.md`;

/**
 * Where the Markdown writes the documents pages bring along, by kind: content a page shows that is a file of its own
 * in Markdown, which the page links. Every kind has its place here, or the typecheck fails.
 */
export const DOCUMENT_FILES = {
  /**
   * The code of a pattern or template, next to its built page: `examples/patterns/header/overlay.md` for
   * `examples/patterns/header/overlay/index.html`. Inline, the code of the examples of a page exceeds what fetch tools
   * pass on unabridged.
   */
  'example-code': ({ id }) => `examples/${id}.md`,
} satisfies Record<PageDocumentKind, (document: PageDocument) => string>;

export const documentFile = (document: PageDocument): string => DOCUMENT_FILES[document.kind](document);

/** The HTML page of a route below a deployment's base path: `/pr-4777/partials/introduction/`. */
export const htmlLink = (prefix: string, route: string): string => `${prefix}/${route ? `${route}/` : ''}`;

/**
 * What `DocsLink` is to the HTML, for the Markdown: turns a route into an absolute URL, so a link works where the
 * Markdown is read without its URL. A page with Markdown is linked at its file, in the framework being written where it
 * differs per framework; a route that redirects, such as a page with tabs, where it leads; anything else at its HTML
 * page; a document a page brings along where `DOCUMENT_FILES` places it. An anchor within the same file stays an anchor.
 *
 * @param baseUrl the deployment, e.g. `https://designsystem.porsche.com/pr-4777`.
 * @param landingOf the page with Markdown a redirecting route leads to, if it has one.
 */
export const markdownLinks =
  (baseUrl: string, landingOf: (route: string) => Page | undefined): LinkResolver =>
  ({ kind, route, hash, page, document }, source) => {
    if (kind === 'file') {
      return `${baseUrl}/${route}`;
    }
    const ownFile = source.document ? documentFile(source.document) : markdownFile(source.page, source.framework);
    const withAnchor = (file: string): string => (hash && file === ownFile ? hash : `${baseUrl}/${file}${hash}`);
    if (kind === 'document') {
      return withAnchor(documentFile(document));
    }
    const target = page ?? landingOf(route);
    return target ? withAnchor(markdownFile(target, source.framework)) : `${htmlLink(baseUrl, route)}${hash}`;
  };

/**
 * The line of a sitemap page in `llms.txt`: its name, linking its first tab, its description and the keys of its tabs,
 * which are their paths. A tab or page that differs per framework is marked, so an agent knows where
 * `<route>.<framework>.md` exists. The documents the page brings along are linked, so an agent reaches them without
 * reading the page. The status of a page follows its name, so an agent knows that a component is deprecated or
 * experimental before it fetches it.
 *
 * @example
 * - [Select](…/components/select/configurator.md): … Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Display](…/components/display/configurator.md) (deprecated): … Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Header](…/patterns/header.md): … Code: [Header: Overlay](…/examples/patterns/header/overlay.md).
 */
export const llmsTxtEntry = (baseUrl: string, title: string, sitemapRoute: string, pages: readonly Page[]): string => {
  const [first] = pages;
  const perFramework = (page: Page): string => (page.kind === 'switchable' ? ' (per framework)' : '');
  const documents = pages.flatMap((page) => page.documents);
  const notes = [
    first.metadata.description,
    first.place.tab
      ? `Tabs: ${pages.map((tab) => `\`${tab.route.slice(sitemapRoute.length + 1)}\`${perFramework(tab)}`).join(', ')}.`
      : first.kind === 'switchable'
        ? 'Per framework.'
        : undefined,
    documents.length > 0
      ? `Code: ${documents.map((document) => `[${document.title}](${baseUrl}/${documentFile(document)})`).join(', ')}.`
      : undefined,
  ].filter(Boolean);
  const { status } = first.place.sitemapPage;
  return `- [${title}](${baseUrl}/${markdownFile(first)})${status ? ` (${status})` : ''}${notes.length > 0 ? `: ${notes.join(' ')}` : ''}`;
};
