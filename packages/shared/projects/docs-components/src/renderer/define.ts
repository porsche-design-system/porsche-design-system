import type { Framework } from '@porsche-design-system/shared/models';
import type { RootContent } from 'mdast';

/**
 * Rendering depends only on the framework and the version described. Where the Markdown is read changes only where its
 * links point, so links keep their Storefront routes here and are resolved per destination afterwards
 * (`pageToMarkdown`).
 */
export type MarkdownOptions = {
  framework: Framework;
  /** The version of the Porsche Design System the pages describe, e.g. `4.12.0`, for links that depend on it. */
  version?: string;
};

export type MarkdownContext = MarkdownOptions & {
  /** Renders MDX children (prose, elements, nested components) to mdast block content. */
  renderChildren: (children: unknown) => RootContent[];
};

export type MarkdownRenderer<P> = (props: P, context: MarkdownContext) => RootContent[];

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
