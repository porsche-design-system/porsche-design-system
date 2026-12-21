/**
 * The API of the Markdown build: the definition of an output and the files it resolves to (`output.ts`), on top of
 * collecting pages and resolving their links (`pages.ts`). Components are defined within this package
 * (`renderer/define.ts`), next to their contracts.
 */

export type {
  MarkdownComponent,
  MarkdownContext,
  MarkdownOptions,
  MarkdownRenderer,
  PageDocument,
} from './define';
export type { Frontmatter } from './frontmatter';
export { frontmatter } from './frontmatter';
export type { PageMetadata } from './mdx';
export type {
  IndexEntry,
  IndexSection,
  Output,
  OutputDefinition,
  OutputFile,
  OutputSources,
  RoutePattern,
} from './output';
export { describeOutput, matchesRoute, outputPaths, resolveOutput } from './output';
export type {
  CollectOptions,
  LinkResolver,
  LinkSource,
  LinkTarget,
  Page,
  PagePlace,
  PageSource,
  Site,
  SiteOptions,
} from './pages';
export { collectPages, createSite, documentToMarkdown, pageTitle, pageToMarkdown } from './pages';
