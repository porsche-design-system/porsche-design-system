import { slug } from 'github-slugger';
import { defineMarkdownComponent } from '../../../renderer/define';

export type TableOfContentsProps = {
  /** The `##` headings of the page, in order. */
  headings: string[];
};

/**
 * Links to the sections of a page.
 *
 * In Markdown, a list of links to the anchors of the headings under a bold label rather than a heading, so the page's
 * `##` headings stay its sections. An agent that reads only the first lines of a file still sees what it covers.
 *
 * @example
 * **Table of Contents**
 *
 * - [Quick start](#quick-start)
 * - [Integration](#integration)
 */
export const TableOfContents = defineMarkdownComponent<TableOfContentsProps>('TableOfContents', ({ headings }) =>
  headings.length === 0
    ? []
    : [
        { type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: 'Table of Contents' }] }] },
        {
          type: 'list',
          ordered: false,
          spread: false,
          children: headings.map((heading) => ({
            type: 'listItem',
            spread: false,
            children: [
              {
                type: 'paragraph',
                children: [{ type: 'link', url: `#${slug(heading)}`, children: [{ type: 'text', value: heading }] }],
              },
            ],
          })),
        },
      ]
);
