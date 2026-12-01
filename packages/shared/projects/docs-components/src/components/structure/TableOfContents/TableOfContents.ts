import { defineMarkdownComponent } from '../../../renderer/define';

export type TableOfContentsProps = {
  /** The `##` headings of the page, in order. */
  headings: string[];
};

/**
 * Links to the sections of a page.
 *
 * In Markdown, nothing: the page's headings are already its structure, so a list of links to them would only repeat
 * them.
 */
export const TableOfContents = defineMarkdownComponent<TableOfContentsProps>('TableOfContents', () => []);
