import type { IndexEntry, Output, OutputDefinition } from '@porsche-design-system/docs-components/markdown';

/**
 * The index of an output as Markdown: `llms.txt` for the Storefront's Markdown, the list of references in the
 * `SKILL.md` of a skill. Both list the same pages in the same way, so an agent reads either the same; what an output
 * lists is `index` of what its definition resolved to, and its links are written from where its index is
 * (`index.path` of its definition).
 */

/** What an index needs of an output: where it writes a page and an example, and how its index links them. */
type IndexedOutput = Pick<Output, 'pathOf' | 'examplePathOf'> & {
  definition: Pick<OutputDefinition, 'name' | 'links' | 'index'>;
};

/**
 * The line of a sitemap page: its name, linking its first tab, its description and the keys of its tabs, which are
 * their paths. A tab or page that differs per framework is marked, so an agent knows where `<route>.<framework>.md`
 * exists. The examples the page brings along as files are linked, so an agent reaches them without reading the page.
 * The status of a page follows its name, so an agent knows that a component is deprecated or experimental before it
 * reads it. A page published elsewhere is linked there, with what it holds.
 *
 * @example
 * - [Select](…/components/select/configurator.md): … Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Display](…/components/display/configurator.md) (deprecated): … Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Header](…/patterns/header.md): … Code: [Header: Overlay](…/examples/patterns/header/overlay.md).
 * - [Changelog](https://github.com/…/CHANGELOG.md): What every release added, …
 */
export const indexEntry = (
  { pathOf, examplePathOf, definition: { name, links, index } }: IndexedOutput,
  { sitemapPage, pages, linked }: IndexEntry
): string => {
  if (!index) {
    throw new Error(`Output "${name}": names no \`index\`, which the links of its entries are written from.`);
  }
  if (linked) {
    return `- [${sitemapPage.title}](${linked.url}): ${linked.description}`;
  }
  const [first] = pages;
  const link = (path: string): string => links.file(path, index.path);
  const documents = pages.flatMap((page) => page.documents);
  const notes = [
    first.metadata.description,
    first.place.tab
      ? `Tabs: ${pages
          .map((tab) => `\`${tab.route.slice(sitemapPage.route.length + 1)}\`${tab.differs ? ' (per framework)' : ''}`)
          .join(', ')}.`
      : first.differs
        ? 'Per framework.'
        : undefined,
    documents.length > 0
      ? `Code: ${documents.map((document) => `[${document.title}](${link(examplePathOf(document))})`).join(', ')}.`
      : undefined,
  ].filter(Boolean);
  const { title, status } = sitemapPage;
  return `- [${title}](${link(pathOf(first))})${status ? ` (${status})` : ''}${notes.length > 0 ? `: ${notes.join(' ')}` : ''}`;
};

/**
 * The lines of an index: a section per category, with its description and the line of each of its pages.
 *
 * @param depth the level of the heading of a category: 2 where the index is the file, as `llms.txt` is.
 */
export const indexSections = (output: IndexedOutput & Pick<Output, 'index'>, depth = 2): string[] =>
  output.index.flatMap(({ category, entries }) => [
    '',
    `${'#'.repeat(depth)} ${category.title}`,
    '',
    ...(category.description ? [category.description, ''] : []),
    ...entries.map((entry) => indexEntry(output, entry)),
  ]);
