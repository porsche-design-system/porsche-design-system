import type { DocsAccessibilityExample } from '../examples.contract';

export type A11yIntegrationExamplesProps = {
  /** The accessibility examples of the component, in their order: `getAccessibilityExamples([…])`, by their ids. */
  examples: DocsAccessibilityExample[];
};
