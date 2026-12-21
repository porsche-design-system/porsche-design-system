import type { OutputDefinition, PageSource } from '@porsche-design-system/docs-components/markdown';
import { FRAMEWORKS } from '@porsche-design-system/shared/models';
import type { DocsRoute } from '../sitemap';
import { pageFile } from './sitemapSources';

/**
 * The Storefront's Markdown: every page next to its HTML, for agents that read the Storefront. It mirrors the sitemap,
 * so this definition states only where it deviates from it. `scripts/buildMarkdown.ts` writes it, with `llms.txt` as
 * its index, and `tests/unit/specs/__snapshots__/outputs/markdown.txt` lists the files it resolves to.
 */

/** A route as the outputs write it, without slashes at its ends: `news/changelog`. */
type Route = DocsRoute extends `/${infer R}` ? R : never;

/** The last section of `llms.txt`, which the llms.txt proposal keeps for what an agent can skip for a shorter context. */
const OPTIONAL = {
  route: '',
  title: 'Optional',
  description: 'The license and the accessibility statement, which an agent rarely needs.',
};

/** A page outside the sitemap, which `llms.txt` lists under `Optional`. */
const optionalPage = (route: Route, title: string): PageSource => ({
  route,
  file: pageFile(route),
  place: { category: OPTIONAL, sitemapPage: { route, title } },
});

/** The HTML page of a route below a deployment's base path: `/pr-4777/partials/introduction/`. */
export const htmlLink = (prefix: string, route: string): string => `${prefix}/${route ? `${route}/` : ''}`;

/** The index of the output, which `build:markdown` writes at its root and pages may link like a file in `public/`. */
export const MARKDOWN_INDEX = 'llms.txt';

/** @param baseUrl the deployment the Markdown is written for, e.g. `https://designsystem.porsche.com/pr-4777`. */
export const markdownOutput = (baseUrl: string) =>
  ({
    name: 'markdown',

    // Every page that differs per framework gets a file for each, and a file at its own path that lists them, so a
    // guessed URL never returns code for the wrong framework.
    frameworks: FRAMEWORKS,
    path: ({ route, framework }) => (framework ? `${route}.${framework}.md` : `${route}.md`),

    // Tabs that hold nothing but previews, which have no counterpart in Markdown. They are written again once their
    // examples have code (#4931). Grid and Media Query also explain the grid and the mixins.
    exclude: [
      {
        match: '{scss,emotion,vanilla-extract}/*/examples',
        except: ['*/grid/examples', '*/media-query/examples'],
      },
      'tailwindcss/focus/examples',
    ],

    // The changelog, at about 270,000 characters, is too long for one file. The `CHANGELOG.md` on `main` lists every
    // release, those after the version described too.
    linked: {
      'news/changelog': {
        url: 'https://github.com/porsche-design-system/porsche-design-system/blob/main/packages/components/CHANGELOG.md',
        description:
          'What every release added, changed, fixed, deprecated and removed, newest first: the `CHANGELOG.md` on GitHub.',
      },
    } satisfies Partial<Record<Route, unknown>>,

    extra: [optionalPage('license', 'License'), optionalPage('accessibility-statement', 'Accessibility Statement')],

    // The code of a pattern or template, next to its built page: `examples/patterns/header/overlay.md` for
    // `examples/patterns/header/overlay/index.html`. Inline, the code of the examples of a page exceeds what fetch tools
    // pass on unabridged. Stories and framework examples are written inline, on the tab that shows them.
    examples: {
      pattern: (id) => `examples/${id}.md`,
      template: (id) => `examples/${id}.md`,
    },

    index: { path: MARKDOWN_INDEX },

    // Absolute URLs, so a link works where the Markdown is read without its URL. A page without Markdown is linked
    // at its HTML page.
    links: {
      file: (path) => `${baseUrl}/${path}`,
      page: (route) => htmlLink(baseUrl, route),
      asset: (path) => `${baseUrl}/${path}`,
    },
  }) satisfies OutputDefinition;
