export type DownloadListProps = {
  /** Files in `public/`, from the root, e.g. `/assets/compulsory-statement.txt`, with the label of their link. */
  items: { href: `/${string}`; label: string }[];
};
