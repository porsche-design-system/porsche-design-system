import { componentMeta } from '@porsche-design-system/component-meta';
import type { ComponentStatus as ComponentStatusContract } from '@porsche-design-system/docs-components/structure/ComponentStatus';
import type { ReactComponentOf } from '@/models/docsComponents';

/** An emoji with a tooltip. */
export const ComponentStatus: ReactComponentOf<typeof ComponentStatusContract> = ({ tagName }) => {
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
