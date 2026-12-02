import { PLink } from '@porsche-design-system/components-react/ssr';
import type { DownloadList as DownloadListContract } from '@porsche-design-system/docs-components/content/DownloadList';
import type { ReactComponentOf } from '@/models/docsComponents';
import { withBasePath } from '@/utils/getBasePath';

/** A row of links. */
export const DownloadList: ReactComponentOf<typeof DownloadListContract> = ({ items }) => (
  <div className="flex flex-wrap gap-static-sm my-fluid-sm">
    {items.map(({ href, label }) => (
      <PLink key={href} variant="secondary" icon="download" href={withBasePath(href)} download={href.split('/').pop()}>
        {label}
      </PLink>
    ))}
  </div>
);
