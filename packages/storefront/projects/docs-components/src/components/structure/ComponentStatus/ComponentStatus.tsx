import { componentMeta } from '@porsche-design-system/component-meta';
import type { ReactProps } from '../../../react';
import type { ComponentStatusProps } from './ComponentStatus.contract';

/** An emoji with a tooltip. */
export const ComponentStatus = ({ tagName }: ReactProps<ComponentStatusProps>) => {
  const meta = componentMeta[tagName];
  return (
    <>
      {meta.isDeprecated && (
        <span title="This component is deprecated and will be removed with the next major release."> 🚫</span>
      )}
      {meta.isExperimental && <span title="This component is experimental and might change in the future."> 🧪</span>}
    </>
  );
};
