/**
 * The API of the Markdown build: collecting pages, resolving their links per output and writing them. Components are
 * defined within this package (`renderer/define.ts`), next to their contracts.
 */

export type { MarkdownComponent, MarkdownContext, MarkdownOptions, MarkdownRenderer } from './define';
export type { Frontmatter } from './frontmatter';
export { frontmatter } from './frontmatter';
export type { PageMetadata } from './mdx';
export type { Location, OutputMap } from './outputs';
export { htmlLink, mapLinks } from './outputs';
export type {
  LinkResolver,
  LinkSource,
  LinkTarget,
  Page,
  PageKind,
  PagePlace,
  PageSource,
  RouteSource,
  Site,
  SiteOptions,
} from './pages';
export { collectPages, createSite, findPages, pageTitle, pageToMarkdown } from './pages';
