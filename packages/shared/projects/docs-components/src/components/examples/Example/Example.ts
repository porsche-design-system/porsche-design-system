import { defineMarkdownComponent } from '../../../renderer/define';
import { pageExampleLinks } from '../pageExample';
import type { BackgroundColor, DocsExample } from '../types';

export type ExampleProps = {
  /** The example, imported by its id: `import form from '@porsche-design-system/examples/components/button/form'`. */
  example: DocsExample;
  /** The background of a story's or framework example's preview. */
  backgroundColor?: BackgroundColor;
};

/**
 * An example of `@porsche-design-system/examples`: its description and its preview – a story or a framework example
 * with its code, a pattern or template with its project. Accessibility examples are rendered by
 * `A11yIntegrationExamples`.
 *
 * The page writes the heading, usually `## {example.title}`, so the table of contents, the anchors and the Markdown of
 * the page read it like any other heading.
 *
 * In Markdown, a pattern or template is its description and links to its built page and to its code, a document the
 * page brings along (`example-code`) and each output places, and the components it is built from. Stories and
 * framework examples have no Markdown implementation yet.
 *
 * @example
 * A header that overlays the hero of a page.
 *
 * - Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)
 * - Source code: [index.html, style.css, main.js](document:example-code/patterns/header/overlay)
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
      throw new Error(
        `Example has no Markdown implementation for stories and framework examples yet ("${example.id}").`
      );
    default:
      throw new Error(`"${example.id}" is an accessibility example; render it with <A11yIntegrationExamples>.`);
  }
});
