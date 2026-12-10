import { defineMarkdownComponent } from '../../../renderer/define';
import type { DownloadListProps } from './DownloadList.contract';

/**
 * Files to download, as links that save the file under its name.
 *
 * In Markdown, a list of links to the files, which each output resolves like any other file.
 *
 * @example
 * - [Compulsory Statement](/assets/compulsory-statement.txt)
 */
export const DownloadList = defineMarkdownComponent<DownloadListProps>('DownloadList', ({ items }) => [
  {
    type: 'list',
    ordered: false,
    spread: false,
    children: items.map(({ href, label }) => ({
      type: 'listItem',
      spread: false,
      children: [
        { type: 'paragraph', children: [{ type: 'link', url: href, children: [{ type: 'text', value: label }] }] },
      ],
    })),
  },
]);
