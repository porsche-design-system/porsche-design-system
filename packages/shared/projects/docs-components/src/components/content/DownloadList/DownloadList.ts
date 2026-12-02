import { declareMarkdownComponent } from '../../../renderer/define';

export type DownloadListProps = {
  /** Files in `public/`, from the root, e.g. `/assets/compulsory-statement.txt`, with the label of their link. */
  items: { href: `/${string}`; label: string }[];
};

/** Files to download, as links that save the file under its name. */
export const DownloadList = declareMarkdownComponent<DownloadListProps>('DownloadList');
