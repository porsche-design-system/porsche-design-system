import { declareMarkdownComponent } from '../../../renderer/define';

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

/** The browser versions a component needs. */
export const BrowserSupport = declareMarkdownComponent<BrowserSupportProps>('BrowserSupport');
