import type { BlockContent } from 'mdast';
import { defineMarkdownComponent } from '../../../src/renderer';

/** Stands for a component with a Markdown implementation: a blockquote under its heading in bold. */
export const Note = defineMarkdownComponent<{ heading: string; children?: unknown }>(
  'Note',
  ({ heading, children }, { renderChildren }) => [
    {
      type: 'blockquote',
      children: [
        { type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: heading }] }] },
        ...(renderChildren(children) as BlockContent[]),
      ],
    },
  ]
);
