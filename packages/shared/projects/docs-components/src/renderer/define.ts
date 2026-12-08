import type { Framework } from '@porsche-design-system/shared/models';
import type { Heading, PhrasingContent, Root, RootContent } from 'mdast';

/**
 * Rendering depends only on the framework and the version described. Where the Markdown is read changes only where its
 * links point, so links keep their Storefront routes here and are resolved per destination afterwards
 * (`pageToMarkdown`).
 */
export type MarkdownOptions = {
  framework: Framework;
  /** The version of the Porsche Design System the pages describe, e.g. `4.12.0`, for links that depend on it. */
  version?: string;
  /** The page being rendered, for a component that links back to it: its route without slashes and its title. */
  page?: { route: string; title: string };
};

/**
 * The kinds of documents a page can bring along. A component decides what a document holds; where it is written and
 * how it is linked is up to each output, whose map has to place every kind named here.
 * - `example-code`: the code of a pattern or template, by the id of the example.
 */
export type PageDocumentKind = 'example-code';

/**
 * A document a page brings along: content a page shows that is a file of its own in Markdown, which the page links.
 * It is the same for every framework.
 */
export type PageDocument = {
  kind: PageDocumentKind;
  /** Identifies the document among those of its kind, e.g. `patterns/header/overlay`. */
  id: string;
  title: string;
  description?: string;
  /** The HTML the document is the Markdown of, from the root: `/examples/patterns/header/overlay/index.html`. */
  url: `/${string}`;
  tree: Root;
};

const DOCUMENT_SCHEME = 'document:';

/** The URL a link to a document holds until an output resolves it: `document:example-code/patterns/header/overlay`. */
export const documentLink = ({ kind, id }: Pick<PageDocument, 'kind' | 'id'>): string =>
  `${DOCUMENT_SCHEME}${kind}/${id}`;

export const isDocumentLink = (url: string): boolean => url.startsWith(DOCUMENT_SCHEME);

export type MarkdownContext = MarkdownOptions & {
  /** Renders MDX children (prose, elements, nested components) to mdast block content. */
  renderChildren: (children: unknown) => RootContent[];
  /** Brings a document along with the page being rendered, and returns the URL that links it (`documentLink`). */
  attach: (document: PageDocument) => string;
};

export type MarkdownRenderer<P> = (props: P, context: MarkdownContext) => RootContent[];

const SUBHEADING = 'subheading';

/**
 * A heading for a part of what a component writes, one level below the heading of the page it stands under. A component
 * can't know that level, so the renderer sets it once the page is rendered.
 */
export const subheading = (children: PhrasingContent[]): Heading => ({
  type: 'heading',
  depth: 6,
  children,
  data: { [SUBHEADING]: true } as Heading['data'],
});

export const isSubheading = (heading: Heading): boolean =>
  (heading.data as Record<string, unknown> | undefined)?.[SUBHEADING] === true;

const MARKDOWN_COMPONENT = Symbol.for('@porsche-design-system/docs-components/markdown-component');

/** Set by the Node hook on every compiled MDX file, so composed MDX renders instead of failing as unregistered. */
export const MDX_CONTENT = Symbol.for('@porsche-design-system/docs-components/mdx-content');

/** `render` is missing for a component whose contract is declared, but whose Markdown implementation is still to come. */
type Definition<P> = { name: string; render?: MarkdownRenderer<P> };

export type MarkdownComponent<P> = ((props: P) => null) & { [MARKDOWN_COMPONENT]: Definition<P> };

/**
 * Registers the Markdown implementation of a component. Only components created here (and compiled MDX) may appear in
 * MDX; everything else fails the build.
 */
export const defineMarkdownComponent = <P>(name: string, render: MarkdownRenderer<P>): MarkdownComponent<P> => {
  const component = (() => null) as unknown as MarkdownComponent<P>;
  Object.defineProperty(component, 'name', { value: name });
  component[MARKDOWN_COMPONENT] = { name, render };
  return component;
};

/**
 * Declares the contract of a component whose Markdown implementation is still to come. MDX can import it, and the
 * Storefront renders its React implementation, but rendering it to Markdown fails with its name and line, so a page
 * that uses it cannot be written as Markdown yet.
 */
export const declareMarkdownComponent = <P>(name: string): MarkdownComponent<P> => {
  const component = (() => null) as unknown as MarkdownComponent<P>;
  Object.defineProperty(component, 'name', { value: name });
  component[MARKDOWN_COMPONENT] = { name };
  return component;
};

export const getMarkdownDefinition = (type: unknown): Definition<unknown> | undefined =>
  (type as Partial<MarkdownComponent<unknown>>)?.[MARKDOWN_COMPONENT] as Definition<unknown> | undefined;

export const isMdxContent = (type: unknown): boolean =>
  typeof type === 'function' && (type as unknown as Record<symbol, unknown>)[MDX_CONTENT] === true;
