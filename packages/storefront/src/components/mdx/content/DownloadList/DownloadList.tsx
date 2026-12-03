import { PLink } from '@porsche-design-system/components-react/ssr';
import { withBasePath } from '@/utils/getBasePath';

type DownloadListProps = {
  /** Files in `public/`, from the root, e.g. `/assets/compulsory-statement.txt`, with the label of their link. */
  items: { href: string; label: string }[];
};

/** Files to download, as a row of links that save the file under its name. */
export const DownloadList = ({ items }: DownloadListProps) => (
  <div className="flex flex-wrap gap-static-sm my-fluid-sm">
    {items.map(({ href, label }) => (
      <PLink
        key={href}
        variant="secondary"
        icon="download"
        href={withBasePath(href as `/${string}`)}
        download={href.split('/').pop()}
      >
        {label}
      </PLink>
    ))}
  </div>
);
