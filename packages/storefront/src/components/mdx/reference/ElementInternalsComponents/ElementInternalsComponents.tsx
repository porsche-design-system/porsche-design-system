import { componentMeta } from '@porsche-design-system/component-meta';
import type { ElementInternalsComponents as ElementInternalsComponentsContract } from '@porsche-design-system/docs-components/reference/ElementInternalsComponents';
import type { TagName } from '@porsche-design-system/shared';
import { Fragment } from 'react';
import type { ReactComponentOf } from '@/models/docsComponents';

export const ElementInternalsComponents: ReactComponentOf<typeof ElementInternalsComponentsContract> = () => {
  const tagNames = (Object.keys(componentMeta) as TagName[])
    .filter((tagName) => componentMeta[tagName]?.hasElementInternals)
    .sort();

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
