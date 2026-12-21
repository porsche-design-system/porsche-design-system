import { PLink } from '@porsche-design-system/components-react/ssr';
import { withBasePath } from '@/utils/getBasePath';
import type { ReactProps } from '../../../react';
import type { DownloadListProps } from './DownloadList.contract';

/** A row of links. */
export const DownloadList = ({ items }: ReactProps<DownloadListProps>) => (
  <div className="flex flex-wrap gap-static-sm my-fluid-sm">
    {items.map(({ href, label }) => (
      <PLink key={href} variant="secondary" icon="download" href={withBasePath(href)} download={href.split('/').pop()}>
        {label}
      </PLink>
    ))}
  </div>
);
