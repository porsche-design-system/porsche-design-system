import type { Output, OutputDefinition, Page } from '@porsche-design-system/docs-components/markdown';
import { MARKDOWN_INDEX } from './markdown';

/**
 * The line of a sitemap page in `llms.txt`, the index of the Storefront's Markdown: its name, linking its first tab,
 * its description and the keys of its tabs, which are their paths. A tab or page that differs per framework is marked,
 * so an agent knows where `<route>.<framework>.md` exists. The examples the page brings along as files are linked, so an
 * agent reaches them without reading the page. The status of a page follows its name, so an agent knows that a
 * component is deprecated or experimental before it fetches it.
 *
 * @param output where the output writes a page and an example, and how its files are linked.
 * @example
 * - [Select](…/components/select/configurator.md): … Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Display](…/components/display/configurator.md) (deprecated): … Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Header](…/patterns/header.md): … Code: [Header: Overlay](…/examples/patterns/header/overlay.md).
 */
export const llmsTxtEntry = (
  {
    pathOf,
    examplePathOf,
    definition: { links },
  }: Pick<Output, 'pathOf' | 'examplePathOf'> & {
    definition: Pick<OutputDefinition, 'links'>;
  },
  title: string,
  sitemapRoute: string,
  pages: readonly Page[]
): string => {
  const [first] = pages;
  const perFramework = (page: Page): string => (page.differs ? ' (per framework)' : '');
  const documents = pages.flatMap((page) => page.documents);
  const notes = [
    first.metadata.description,
    first.place.tab
      ? `Tabs: ${pages.map((tab) => `\`${tab.route.slice(sitemapRoute.length + 1)}\`${perFramework(tab)}`).join(', ')}.`
      : first.differs
        ? 'Per framework.'
        : undefined,
    documents.length > 0
      ? `Code: ${documents.map((document) => `[${document.title}](${links.file(examplePathOf(document), MARKDOWN_INDEX)})`).join(', ')}.`
      : undefined,
  ].filter(Boolean);
  const { status } = first.place.sitemapPage;
  return `- [${title}](${links.file(pathOf(first), MARKDOWN_INDEX)})${status ? ` (${status})` : ''}${notes.length > 0 ? `: ${notes.join(' ')}` : ''}`;
};
