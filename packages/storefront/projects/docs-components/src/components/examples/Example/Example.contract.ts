import type { BackgroundColor, DocsExample } from '../examples.contract';

export type ExampleProps = {
  /** The example, imported by its id: `import form from '@porsche-design-system/examples/components/button/form'`. */
  example: DocsExample;
  /** The background of a story's or framework example's preview. */
  backgroundColor?: BackgroundColor;
};
