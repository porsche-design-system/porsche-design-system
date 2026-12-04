/**
 * The API of the Markdown build: collecting pages, resolving their links per output and writing them. Components are
 * defined within this package (`renderer/define.ts`), next to their contracts.
 */

export { getPageExampleCodePath, pageExampleCode } from '../components/examples/pageExample';
export type { DocsPageExample } from '../components/examples/types';
export type { MarkdownComponent, MarkdownContext, MarkdownOptions, MarkdownRenderer } from './define';
export type { Frontmatter } from './frontmatter';
export { frontmatter } from './frontmatter';
export type { PageMetadata } from './mdx';
export type {
  LinkResolver,
  LinkSource,
  LinkTarget,
  Page,
  PageKind,
  PagePlace,
  PageSource,
  Site,
  SiteOptions,
} from './pages';
export { collectPages, createPage, createSite, pageTitle, pageToMarkdown } from './pages';
