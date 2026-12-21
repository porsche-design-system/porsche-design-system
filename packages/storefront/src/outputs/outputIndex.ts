import type { IndexEntry, Output, OutputDefinition } from '@porsche-design-system/docs-components/markdown';

/**
 * The index of an output as Markdown: `llms.txt` for the Storefront's Markdown, the list of references in the
 * `SKILL.md` of a skill. Both list the same pages in the same way, so an agent reads either the same; what an output
 * lists is `index` of what its definition resolved to, and its links are written from where its index is
 * (`index.path` of its definition).
 *
 * They differ in one thing, the tabs of a page (`linkTabs`). On the web an agent may only open an address it was
 * given, so `llms.txt` links every tab. The files of a skill are next to each other on disk, so its `SKILL.md` names
 * them, which keeps what is read on every use of the skill short.
 */

/** How an index lists its pages. */
export type IndexOptions = {
  /** Whether the line of a page links each of its tabs. It names them otherwise, and links the first. */
  linkTabs?: boolean;
};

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
 * `describe` says whether the line holds the description of the page: `indexSections` leaves out one that tells
 * nothing of its page (`tellsNothing`). `linkTabs` says whether each tab is linked or named.
 *
 * @example
 * - [Select](…/components/select/configurator.md): … Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Select](…/components/select/configurator.md): Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Select](…/select/configurator.md): Tabs: [configurator](…/configurator.md) (per framework), [usage](…/usage.md).
 * - [Display](…/components/display/configurator.md) (deprecated): … Tabs: `configurator` (per framework), `usage`, `api`.
 * - [Header](…/patterns/header.md): … Code: [Header: Overlay](…/examples/patterns/header/overlay.md).
 * - [Changelog](https://github.com/…/CHANGELOG.md): What every release added, …
 */
export const indexEntry = (
  { pathOf, examplePathOf, definition: { name, links, index } }: IndexedOutput,
  { sitemapPage, pages, linked }: IndexEntry,
  { describe = true, linkTabs = false }: IndexOptions & { describe?: boolean } = {}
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
    describe ? first.metadata.description : undefined,
    first.place.tab
      ? `Tabs: ${pages
          .map((tab) => {
            const name = tab.route.slice(sitemapPage.route.length + 1);
            return `${linkTabs ? `[${name}](${link(pathOf(tab))})` : `\`${name}\``}${tab.differs ? ' (per framework)' : ''}`;
          })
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

/** What the description of a page says apart from the name of the page, for comparing it with those of other pages. */
const withoutItsName = ({ sitemapPage, pages }: IndexEntry): string | undefined =>
  pages?.[0].metadata.description?.toLowerCase().replaceAll(sitemapPage.title.toLowerCase(), '…');

/**
 * For each page of a category, whether its description tells nothing of it: it says of another page of the category
 * what it says of this one, but for their names, as "Learn how to use the Porsche Design System's Button component.
 * …" does. Such a description is written for the search result of the page, where it stands alone; in a list of the
 * pages of its category it only repeats their names.
 */
const tellsNothing = (entries: readonly IndexEntry[]): boolean[] => {
  const descriptions = entries.map(withoutItsName);
  return descriptions.map(
    (description) => description !== undefined && descriptions.filter((other) => other === description).length > 1
  );
};

/**
 * The lines of an index: a section per category, with its description and the line of each of its pages. A line holds
 * the description of its page unless it tells nothing of it (`tellsNothing`), which keeps an index, read as a whole,
 * to what tells its pages apart.
 *
 * @param depth the level of the heading of a category: 2 where the index is the file, as `llms.txt` is.
 */
export const indexSections = (
  output: IndexedOutput & Pick<Output, 'index'>,
  { depth = 2, linkTabs }: IndexOptions & { depth?: number } = {}
): string[] =>
  output.index.flatMap(({ category, entries }) => {
    const undescribed = tellsNothing(entries);
    return [
      '',
      `${'#'.repeat(depth)} ${category.title}`,
      '',
      ...(category.description ? [category.description, ''] : []),
      ...entries.map((entry, i) => indexEntry(output, entry, { describe: !undescribed[i], linkTabs })),
    ];
  });
