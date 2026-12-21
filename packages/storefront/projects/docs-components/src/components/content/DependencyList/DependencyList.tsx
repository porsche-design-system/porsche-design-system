import { PTag } from '@porsche-design-system/components-react/ssr';
import type { ReactProps } from '../../../react';
import type { DependencyListProps } from './DependencyList.contract';

/** A row of tags. */
export const DependencyList = ({ items }: ReactProps<DependencyListProps>) => (
  <div className="flex flex-wrap gap-static-sm my-fluid-sm">
    {items.map((item) => (
      <PTag key={item} compact={true} variant="info">
        {item}
      </PTag>
    ))}
  </div>
);
