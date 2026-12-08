import type { A11yIntegrationExamples as A11yIntegrationExamplesContract } from '@porsche-design-system/docs-components/examples/A11yIntegrationExamples';
import type { ReactComponentOf } from '@/models/docsComponents';
import { H2 } from '../../elements/Typography';
import { A11yIntegrationExamplesClient } from './A11yIntegrationExamplesClient';

/**
 * The page resolves the examples (`getAccessibilityExamples`), so only serializable strings reach the client-side
 * framework selector. Snippets carry no scaffolding, so they are color-scheme independent.
 */
export const A11yIntegrationExamples: ReactComponentOf<typeof A11yIntegrationExamplesContract> = ({ examples }) => {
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
