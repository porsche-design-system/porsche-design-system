import { resolveFrameworkValues } from '@porsche-design-system/shared';
import type { ReactProps } from '../../../react';
import { CodeBlock } from '../../elements/CodeBlock';
import { FrameworkContent } from '../FrameworkContent';
import type { FrameworkCodeBlockProps } from './FrameworkCodeBlock.contract';
import { normalizeCodeBlock } from './FrameworkCodeBlock.contract';

/** Follows the selected framework, highlighted on the server for every framework. */
export const FrameworkCodeBlock = ({ language, render }: ReactProps<FrameworkCodeBlockProps>) => (
  <FrameworkContent
    content={resolveFrameworkValues((context) => (
      <CodeBlock language={language}>{normalizeCodeBlock(render(context))}</CodeBlock>
    ))}
  />
);
