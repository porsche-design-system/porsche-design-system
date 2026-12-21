import { PHeading, PLinkPure } from '@porsche-design-system/components-react/ssr';
import { DocsLink } from '@/components/common/DocsLink';
import { getHeadingAnchorId } from '@/links';
import { withBasePath } from '@/utils/getBasePath';
import type { ReactProps } from '../../../react';
import type { TableOfContentsProps } from './TableOfContents.contract';

/** A heading and a list of links to the sections. */
export const TableOfContents = ({ headings, headingIdPrefix }: ReactProps<TableOfContentsProps>) => {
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
