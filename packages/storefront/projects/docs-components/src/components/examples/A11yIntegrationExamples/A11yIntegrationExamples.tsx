import type { ReactProps } from '../../../react';
import { H2 } from '../../elements/Typography';
import type { A11yIntegrationExamplesProps } from './A11yIntegrationExamples.contract';
import { A11yIntegrationExamplesClient } from './A11yIntegrationExamplesClient';

/**
 * The page resolves the examples (`getAccessibilityExamples`), so only serializable strings reach the client-side
 * framework selector. Snippets carry no scaffolding, so they are color-scheme independent.
 */
export const A11yIntegrationExamples = ({ examples }: ReactProps<A11yIntegrationExamplesProps>) => {
  if (examples.length === 0) {
    return null;
  }

  return (
    <>
      <H2>Integration examples</H2>
      <A11yIntegrationExamplesClient
        examples={examples.map(({ id, title, antiPattern, recommended }) => ({
          key: id,
          name: title,
          antiPattern,
          recommended,
        }))}
      />
    </>
  );
};
