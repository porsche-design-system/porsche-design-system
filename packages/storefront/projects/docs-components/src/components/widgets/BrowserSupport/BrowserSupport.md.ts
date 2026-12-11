import type { PhrasingContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import { metaTable } from '../../reference/metaTable.md';
import type { BrowserSupportProps } from './BrowserSupport.contract';

const BROWSERS = {
  chrome: 'Chrome',
  edge: 'Edge',
  safari: 'Safari',
  firefox: 'Firefox',
  chromeForAndroid: 'Chrome for Android',
  safariForIOS: 'Safari for iOS',
} as const satisfies Record<keyof BrowserSupportProps['support'], string>;

const text = (value: string): PhrasingContent[] => [{ type: 'text', value }];

/**
 * The browser versions a component needs.
 *
 * In Markdown, a table with a row per browser: the version it needs, and the note
 * where a browser supports the component only partially, which the Storefront shows in a popover.
 *
 * @example
 * | Browser | Version |
 * | ------- | ------- |
 * | Chrome  | >= 120  |
 * | Safari  | >= 17.4 |
 */
export const BrowserSupport = defineMarkdownComponent<BrowserSupportProps>('BrowserSupport', ({ support }) => {
  const rows = Object.entries(BROWSERS).map(([key, browser]) => ({
    browser,
    status: support[key as keyof typeof BROWSERS],
  }));
  const hasNote = rows.some(({ status }) => typeof status !== 'string');
  return metaTable(rows, [
    { label: 'Browser', cell: ({ browser }) => text(browser) },
    { label: 'Version', cell: ({ status }) => text(`>= ${typeof status === 'string' ? status : status.version}`) },
    ...(hasNote
      ? [
          {
            label: 'Note',
            cell: ({ status }: (typeof rows)[number]) => (typeof status === 'string' ? [] : text(status.message)),
          },
        ]
      : []),
  ]);
});
