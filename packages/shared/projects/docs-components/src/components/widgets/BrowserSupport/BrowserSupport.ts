import type { PhrasingContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import { metaTable } from '../../reference/metaTable';

/** A version with a note, e.g. where a browser supports a component only partially. */
export type BrowserSupportStatus = { version: string; support: 'full' | 'partial'; message: string };

export type BrowserSupportProps = {
  /** The version each browser needs, or its status. */
  support: {
    chrome: string | BrowserSupportStatus;
    edge: string | BrowserSupportStatus;
    safari: string | BrowserSupportStatus;
    firefox: string | BrowserSupportStatus;
    chromeForAndroid: string | BrowserSupportStatus;
    safariForIOS: string | BrowserSupportStatus;
  };
};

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
 * | Browser | Version  | Note |
 * | ------- | -------- | ---- |
 * | Chrome  | >= 120   |      |
 * | Safari  | >= 17.4  |      |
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
