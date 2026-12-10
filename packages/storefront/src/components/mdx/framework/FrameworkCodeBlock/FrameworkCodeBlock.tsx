import type { FrameworkCodeBlock as FrameworkCodeBlockContract } from '@porsche-design-system/docs-components/framework/FrameworkCodeBlock';
import { normalizeCodeBlock } from '@porsche-design-system/docs-components/framework/FrameworkCodeBlock/data';
import { resolveFrameworkValues } from '@porsche-design-system/shared';
import type { ReactComponentOf } from '@/models/docsComponents';
import { CodeBlock } from '../../elements/CodeBlock';
import { FrameworkContent } from '../FrameworkContent';

/** Follows the selected framework, highlighted on the server for every framework. */
export const FrameworkCodeBlock: ReactComponentOf<typeof FrameworkCodeBlockContract> = ({ language, render }) => (
  <FrameworkContent
    content={resolveFrameworkValues((context) => (
      <CodeBlock language={language}>{normalizeCodeBlock(render(context))}</CodeBlock>
    ))}
  />
);
