import type { ElementInternalsComponents as ElementInternalsComponentsContract } from '@porsche-design-system/docs-components/reference/ElementInternalsComponents';
import { getElementInternalsTagNames } from '@porsche-design-system/docs-components/reference/ElementInternalsComponents/data';
import { Fragment } from 'react';
import type { ReactComponentOf } from '@/models/docsComponents';

export const ElementInternalsComponents: ReactComponentOf<typeof ElementInternalsComponentsContract> = () => {
  const tagNames = getElementInternalsTagNames();

  return (
    <>
      {tagNames.map((tagName, index) => (
        <Fragment key={tagName}>
          {index > 0 && ', '}
          <code className="my-fluid-md rounded-lg">{tagName}</code>
        </Fragment>
      ))}
    </>
  );
};
