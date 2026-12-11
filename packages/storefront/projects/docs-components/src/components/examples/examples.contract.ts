import type { Framework } from '@porsche-design-system/shared/models';

/**
 * An example as a docs component reads it: the data of an example module of `@porsche-design-system/examples`, which a
 * page imports by its id. Only what the components need; the Storefront's React implementations take the full modules,
 * which have to fit these types.
 */
type DocsExampleBase = {
  id: string;
  title: string;
  /** The MDX source of its description; plain text for a pattern or a template. */
  description?: string;
  /** Its description, compiled. */
  Description?: unknown;
};

/** A story or a framework example: code for every framework. */
export type DocsCodeExample = DocsExampleBase & {
  kind: 'story' | 'framework';
  code: Record<Framework, string>;
};

/** A pattern or a template: a page of its own. */
export type DocsPageExample = DocsExampleBase & {
  kind: 'pattern' | 'template';
  description: string;
  /** The tag names of the components it is built from. */
  components: string[];
  /** The files of its project: path in the project → content. */
  files: Record<string, string>;
  /** Where its built page is served, relative to the root of a site and without its base path. */
  url: string;
  /** The color schemes it is built for; the light one only when left out. */
  colorSchemes?: ('light' | 'dark')[];
};

/** An anti-pattern and its recommendation, as snippets for every framework. */
export type DocsAccessibilityExample = DocsExampleBase & {
  kind: 'accessibility';
  antiPattern: Record<Framework, string>;
  recommended: Record<Framework, string>;
};

export type DocsExample = DocsCodeExample | DocsPageExample | DocsAccessibilityExample;

/** The background of a preview. */
export type BackgroundColor = 'base' | 'surface';
