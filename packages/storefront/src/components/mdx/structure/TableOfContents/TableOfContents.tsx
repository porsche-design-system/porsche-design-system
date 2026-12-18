import { PHeading, PLinkPure } from '@porsche-design-system/components-react/ssr';
import type { TableOfContents as TableOfContentsContract } from '@porsche-design-system/docs-components/structure/TableOfContents';
import { DocsLink } from '@/components/common/DocsLink';
import { getHeadingAnchorId } from '@/links';
import type { ReactComponentOf } from '@/models/docsComponents';
import { withBasePath } from '@/utils/getBasePath';

/** A heading and a list of links to the sections. */
export const TableOfContents: ReactComponentOf<typeof TableOfContentsContract> = ({ headings, headingIdPrefix }) => {
  if (headings.length === 0) {
    return null;
  }

  return (
    <>
      <PHeading className="mt-fluid-lg" size="md" tag="h2">
        Table of Contents
      </PHeading>
      <ul className="toc mt-fluid-sm mb-fluid-lg">
        {headings.map((heading) => (
          <li key={heading}>
            <PLinkPure iconSource={withBasePath('/assets/icon-return.svg')}>
              <DocsLink href={`#${headingIdPrefix ? `${headingIdPrefix}-` : ''}${getHeadingAnchorId(heading)}`}>
                {heading}
              </DocsLink>
            </PLinkPure>
          </li>
        ))}
      </ul>
    </>
  );
};
