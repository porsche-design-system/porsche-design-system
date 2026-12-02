import type { ListItem } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { DocsPageExample } from '../types';
import { getDemoApplicationUrls } from './data';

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

const item = (label: string, text: string, url: string): ListItem => ({
  type: 'listItem',
  spread: false,
  children: [
    {
      type: 'paragraph',
      children: [
        { type: 'text', value: `${label}: ` },
        { type: 'link', url, children: [{ type: 'text', value: text }] },
      ],
    },
  ],
});

/**
 * A website, live and with its source: a pattern or template, or a demo app of the examples repository.
 *
 * In Markdown, a demo app is a list of two links, to the running app and to its source, both of the major version the
 * pages describe. Patterns and templates have no Markdown implementation yet.
 *
 * @example
 * - Live: [React: Demo application](https://porsche-design-system.github.io/examples/v4/react)
 * - Source code: [frameworks/react](https://github.com/porsche-design-system/examples/tree/v4/frameworks/react)
 */
export const WebsiteViewer = defineMarkdownComponent<WebsiteViewerProps>('WebsiteViewer', (props, { version }) => {
  if ('example' in props) {
    throw new Error(
      `WebsiteViewer has no Markdown implementation for patterns and templates yet ("${props.example.id}").`
    );
  }
  const majorVersion = Number.parseInt(version ?? '', 10);
  if (Number.isNaN(majorVersion)) {
    throw new Error('WebsiteViewer links the demo app of a major version: render with the `version` option.');
  }
  const { view, source } = getDemoApplicationUrls(props, majorVersion);
  return [
    {
      type: 'list',
      ordered: false,
      spread: false,
      children: [item('Live', props.title, view), item('Source code', props.sourceCodePath, source)],
    },
  ];
});
