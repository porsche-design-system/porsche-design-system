import { Fragment } from 'react';
import { getElementInternalsTagNames } from './ElementInternalsComponents.contract';

export const ElementInternalsComponents = () => {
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
