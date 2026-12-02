import { declareMarkdownComponent } from '../../../renderer/define';
import type { DocsPageExample } from '../types';

export type WebsiteViewerProps =
  | {
      /** A pattern or template, as `Example` renders it. */
      example: DocsPageExample;
      /** The URL this deployment serves the built page at. */
      src: string;
      /** Where this deployment serves the media of the examples, slug included. */
      mediaPath: string;
    }
  | {
      /** Path segment appended to the GitHub examples tree URL, e.g. `frameworks/vue`. */
      sourceCodePath: string;
      /** Path segment appended to the GitHub Pages examples URL, e.g. `vue`. */
      viewPath: string;
      /** Accessible title for the iframe. */
      title: string;
    };

/** A website, live and with its source: a pattern or template, or a demo app of the examples repository. */
export const WebsiteViewer = declareMarkdownComponent<WebsiteViewerProps>('WebsiteViewer');
