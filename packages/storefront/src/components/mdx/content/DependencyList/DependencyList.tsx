import { PTag } from '@porsche-design-system/components-react/ssr';
import type { DependencyList as DependencyListContract } from '@porsche-design-system/docs-components/content/DependencyList';
import type { ReactComponentOf } from '@/models/docsComponents';

/** A row of tags. */
export const DependencyList: ReactComponentOf<typeof DependencyListContract> = ({ items }) => (
  <div className="flex flex-wrap gap-static-sm my-fluid-sm">
    {items.map((item) => (
      <PTag key={item} compact={true} variant="info">
        {item}
      </PTag>
    ))}
  </div>
);
