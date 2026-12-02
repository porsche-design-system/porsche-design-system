import { declareMarkdownComponent } from '../../../renderer/define';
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
 */
export const Example = declareMarkdownComponent<ExampleProps>('Example');
