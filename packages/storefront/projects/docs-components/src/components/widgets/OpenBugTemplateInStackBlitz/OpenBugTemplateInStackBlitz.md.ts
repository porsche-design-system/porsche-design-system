import { defineMarkdownComponent } from '../../../renderer/define';

/**
 * Opens a bug report template in StackBlitz.
 *
 * In Markdown, a sentence that points to the HTML page, which opens it: the template is put together in the browser,
 * so there is no URL to link.
 *
 * @example
 * The template opens from the HTML page this file mirrors, the `url` of its frontmatter.
 */
export const OpenBugTemplateInStackBlitz = defineMarkdownComponent<object>('OpenBugTemplateInStackBlitz', () => [
  {
    type: 'paragraph',
    children: [
      { type: 'text', value: 'The template opens from the HTML page this file mirrors, the ' },
      { type: 'inlineCode', value: 'url' },
      { type: 'text', value: ' of its frontmatter.' },
    ],
  },
]);
