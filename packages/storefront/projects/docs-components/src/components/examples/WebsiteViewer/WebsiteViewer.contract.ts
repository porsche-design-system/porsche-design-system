import type { DocsPageExample } from '../examples.contract';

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

/** The framework demo applications live in, and are deployed from, the examples repository, one branch per major. */
const GITHUB_TREE_BASE = 'https://github.com/porsche-design-system/examples/tree';

const GITHUB_PAGES_BASE = 'https://porsche-design-system.github.io/examples';

/** Where a demo application of the examples repository runs and where its source is, for a major version. */
export const getDemoApplicationUrls = (
  { sourceCodePath, viewPath }: { sourceCodePath: string; viewPath: string },
  majorVersion: number
): { view: `https://${string}`; source: `https://${string}` } => ({
  view: `${GITHUB_PAGES_BASE}/v${majorVersion}/${viewPath}`,
  source: `${GITHUB_TREE_BASE}/v${majorVersion}/${sourceCodePath}`,
});

/**
 * The files of a pattern's or template's project that are shown as its code, in this order. `package.json` and
 * `vite.config.ts`, the setup every project shares, are left to StackBlitz.
 */
export const EXAMPLE_CODE_FILES = [
  { file: 'index.html', name: 'HTML', language: 'html' },
  { file: 'style.css', name: 'CSS', language: 'css' },
  { file: 'main.js', name: 'JS', language: 'js' },
] as const;
