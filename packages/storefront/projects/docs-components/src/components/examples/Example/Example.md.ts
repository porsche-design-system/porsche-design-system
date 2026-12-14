import { defineMarkdownComponent } from '../../../renderer/define';
import { jsx } from '../../../renderer/jsx-runtime';
import { CODE_LANGUAGES } from '../../playground/ComponentStory/ComponentStory.contract';
import { pageExampleLinks } from '../pageExample.md';
import type { ExampleProps } from './Example.contract';

/**
 * An example of `@porsche-design-system/examples`: its description and its preview – a story or a framework example
 * with its code, a pattern or template with its project. Accessibility examples are rendered by
 * `A11yIntegrationExamples`.
 *
 * The page writes the heading, usually `## {example.title}`, so the table of contents, the anchors and the Markdown of
 * the page read it like any other heading.
 *
 * In Markdown, a story or a framework example is its description and its code for the framework being written, as one
 * code block. A pattern or template is its description and links to its built page and to its code, a document the
 * page brings along and each output places (`examples` of its definition), and the components it is built from.
 *
 * @example
 * The default `pdsTheme` with regular spacing and icon sizes.
 *
 * ```tsx
 * import { pdsTheme } from '@porsche-design-system/components-react/ag-grid';
 * …
 * ```
 *
 * @example
 * A header that overlays the hero of a page.
 *
 * - Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)
 * - Source code: [index.html, style.css, main.js](document:pattern/patterns/header/overlay)
 * - Components: [`p-button`](/components/button), [`p-crest`](/components/crest)
 */
export const Example = defineMarkdownComponent<ExampleProps>('Example', ({ example }, context) => {
  switch (example.kind) {
    case 'pattern':
    case 'template':
      return [
        { type: 'paragraph', children: [{ type: 'text', value: example.description }] },
        pageExampleLinks(example, context),
      ];
    case 'story':
    case 'framework':
      return [
        ...(example.Description ? context.renderChildren(jsx(example.Description as () => unknown, {})) : []),
        { type: 'code', lang: CODE_LANGUAGES[context.framework], value: example.code[context.framework] },
      ];
    default:
      throw new Error(`"${example.id}" is an accessibility example; render it with <A11yIntegrationExamples>.`);
  }
});
