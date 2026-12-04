import * as partials from '@porsche-design-system/components-react/partials';
import type { PartialDocs as PartialDocsContract } from '@porsche-design-system/docs-components/reference/PartialDocs';
import { getPartialUsage } from '@porsche-design-system/docs-components/reference/PartialDocs/data';
import type { ReactComponentOf } from '@/models/docsComponents';
import { CodeBlock } from '../../elements/CodeBlock';
import { H3, P } from '../../elements/Typography';
import { FrameworkCodePreview } from '../../framework/FrameworkCodePreview';

// Apply some basic formatting to make the output easier readable
const formatPartial = (partial: unknown): string =>
  typeof partial === 'string' ? partial.replace(/(>)/g, '>\n').replace(/(<\/)/g, '\n</') : String(partial);

/** Server component on purpose: partials may only be called at build time. */
export const PartialDocs: ReactComponentOf<typeof PartialDocsContract> = ({ name, location, partialCalls }) => {
  const partialOutput = partialCalls
    .map(({ comment, params }) => {
      const paramObj = Object.fromEntries(params.map(({ key, value }) => [key, value]));
      const partialResult = (partials as any)[name](paramObj);
      return `${comment ? `// ${comment}\n` : ''}${formatPartial(partialResult)}`;
    })
    .join('\n');

  return (
    <>
      <FrameworkCodePreview frameworkMarkup={getPartialUsage(name, location, partialCalls)} next={true} />
      <H3>Output</H3>
      <P>The result of this partial looks like this:</P>
      <CodeBlock className="markup select-none" language="html" label={`${name} partial output`}>
        {partialOutput}
      </CodeBlock>
    </>
  );
};
