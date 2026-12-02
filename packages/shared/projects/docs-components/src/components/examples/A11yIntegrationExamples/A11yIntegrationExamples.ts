import { declareMarkdownComponent } from '../../../renderer/define';

export type A11yIntegrationExamplesProps = {
  /** The accessibility examples of the component, by id, in their order. */
  examples: string[];
};

/** The accessibility examples of a component, each an anti-pattern and its recommendation, under their heading. */
export const A11yIntegrationExamples =
  declareMarkdownComponent<A11yIntegrationExamplesProps>('A11yIntegrationExamples');
