import * as partials from '@porsche-design-system/components-react/partials';
import type { PartialDocs as PartialDocsContract } from '@porsche-design-system/docs-components/reference/PartialDocs';
import { PARTIAL_LINE_LANGUAGES } from '@porsche-design-system/docs-components/reference/PartialDocs/data';
import { Fragment } from 'react';
import type { ReactComponentOf } from '@/models/docsComponents';
import { FRAMEWORKS_WITH_NEXT } from '@/models/framework';
import { CodeBlock } from '../../elements/CodeBlock';
import { H3, P } from '../../elements/Typography';
import { FrameworkCodePreview } from '../../framework/FrameworkCodePreview';
import { FrameworkContent } from '../../framework/FrameworkContent';

// Apply some basic formatting to make the output easier readable
const formatPartial = (partial: unknown): string =>
  typeof partial === 'string' ? partial.replace(/(>)/g, '>\n').replace(/(<\/)/g, '\n</') : String(partial);

/** Server component on purpose: partials may only be called at build time. */
export const PartialDocs: ReactComponentOf<typeof PartialDocsContract> = ({
  partial: { name, usage, alternatives, partialCalls },
}) => {
  const partialOutput = partialCalls
    .map(({ comment, params }) => {
      const paramObj = Object.fromEntries(params.map(({ key, value }) => [key, value]));
      const partialResult = (partials as any)[name](paramObj);
      return `${comment ? `// ${comment}\n` : ''}${formatPartial(partialResult)}`;
    })
    .join('\n');

  return (
    <>
      <FrameworkCodePreview frameworkMarkup={usage} next={true} />
      {alternatives.length > 0 && (
        <>
          <H3>Alternatives</H3>
          <P>The same usage with other options: the call that changes, and the line of the usage that holds it.</P>
          <FrameworkContent
            content={Object.fromEntries(
              FRAMEWORKS_WITH_NEXT.map((framework) => [
                framework,
                alternatives.map((alternative) => (
                  <Fragment key={alternative.name}>
                    <P>
                      {alternative.name}: <code className="rounded-lg">{alternative.call[framework]}</code>
                    </P>
                    <CodeBlock
                      className="markup"
                      language={PARTIAL_LINE_LANGUAGES[framework]}
                      label={`${name}: ${alternative.name}`}
                    >
                      {alternative.line[framework]}
                    </CodeBlock>
                  </Fragment>
                )),
              ])
            )}
          />
        </>
      )}
      <H3>Output</H3>
      <P>The result of this partial looks like this:</P>
      <CodeBlock className="markup select-none" language="html" label={`${name} partial output`}>
        {partialOutput}
      </CodeBlock>
    </>
  );
};
