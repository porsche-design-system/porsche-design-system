import type { ElementContent, Properties } from 'hast';
import { toMdast } from 'hast-util-to-mdast';
import type { Heading, Root, RootContent, Text } from 'mdast';
import { gfmToMarkdown } from 'mdast-util-gfm';
import { type Options, toMarkdown } from 'mdast-util-to-markdown';
import { visit } from 'unist-util-visit';
import {
  documentLink,
  getMarkdownDefinition,
  isMdxContent,
  isSubheading,
  type MarkdownContext,
  type MarkdownOptions,
  type PageDocument,
} from './define';
import { Fragment, isMarkdownElement, type MarkdownElement } from './jsx-runtime';

/**
 * The HTML elements MDX emits for Markdown syntax, plus `div` and `span` as plain containers. Anything else in MDX
 * (`input`, `button`, …) is a live demo and has no meaning in Markdown, so it fails the build.
 */
const ALLOWED_ELEMENTS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'a',
  'img',
  'strong',
  'b',
  'em',
  'i',
  'del',
  'code',
  'pre',
  'br',
  'hr',
  'blockquote',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'div',
  'span',
]);

/** A registered component's mdast output, carried through the hast tree until the final conversion. */
type EmbeddedMdast = { type: 'mdast'; nodes: RootContent[] };

const TO_MARKDOWN_OPTIONS: Options = {
  extensions: [gfmToMarkdown()],
  bullet: '-',
  listItemIndent: 'one',
  rule: '-',
  ruleRepetition: 3,
  fences: true,
  emphasis: '*',
  strong: '*',
};

const toProperties = (props: Record<string, unknown>): Properties => {
  const properties: Properties = {};
  for (const [key, value] of Object.entries(props)) {
    if (key === 'children' || value === undefined || value === null) {
      continue;
    }
    if (key === 'className' && typeof value === 'string') {
      properties.className = value.split(/\s+/);
    } else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      properties[key] = value;
    }
  }
  return properties;
};

/** React's `forwardRef` and `memo` components are objects, so their name is on `displayName` or the wrapped function. */
const componentName = (type: unknown): string => {
  const candidate = type as { name?: string; displayName?: string; render?: { name?: string } };
  return candidate?.displayName || candidate?.name || candidate?.render?.name || 'anonymous';
};

const position = ({ source }: MarkdownElement): string =>
  source?.fileName ? ` (${source.fileName}:${source.lineNumber}:${source.columnNumber})` : '';

const toHast = (node: unknown, context: MarkdownContext): ElementContent[] => {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return [];
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return [{ type: 'text', value: String(node) }];
  }
  if (Array.isArray(node)) {
    return node.flatMap((child) => toHast(child, context));
  }
  if (!isMarkdownElement(node)) {
    throw new Error(`Unsupported value in MDX: ${JSON.stringify(node)}`);
  }

  const { type, props } = node;
  if (type === Fragment) {
    return toHast(props.children, context);
  }
  if (typeof type === 'string') {
    if (!ALLOWED_ELEMENTS.has(type)) {
      throw new Error(
        `HTML element <${type}> is not allowed in MDX${position(node)}. ` +
          'Use a component with a Markdown implementation instead.'
      );
    }
    return [
      {
        type: 'element',
        tagName: type,
        properties: toProperties(props),
        children: toHast(props.children, context),
      },
    ];
  }
  if (isMdxContent(type)) {
    return toHast((type as (props: unknown) => unknown)(props), context);
  }
  const definition = getMarkdownDefinition(type);
  if (definition && !definition.render) {
    throw new Error(`Component "${definition.name}" in MDX${position(node)} has no Markdown implementation yet.`);
  }
  if (definition?.render) {
    const nodes = definition.render(props, context);
    // Plain text joins the text around it, so that it can stand in an element that only holds text, such as `code`.
    if (nodes.length > 0 && nodes.every((child) => child.type === 'text')) {
      return nodes.map((child) => ({ type: 'text', value: (child as Text).value }));
    }
    const embedded: EmbeddedMdast = { type: 'mdast', nodes };
    return [embedded as unknown as ElementContent];
  }
  throw new Error(
    `Unregistered component "${componentName(type)}" in MDX${position(node)}. ` +
      'Give it a contract with a Markdown implementation in @porsche-design-system/docs-components, ' +
      'e.g. src/components/content/Notification/Notification.ts.'
  );
};

const hastToMdast = (children: ElementContent[]): RootContent[] =>
  (
    toMdast(
      { type: 'root', children },
      { document: true, nodeHandlers: { mdast: (_state, node) => (node as EmbeddedMdast).nodes } }
    ) as Root
  ).children;

const createContext = (options: MarkdownOptions, documents: PageDocument[]): MarkdownContext => {
  const context: MarkdownContext = {
    ...options,
    renderChildren: (children) => hastToMdast(toHast(children, context)),
    attach: (document) => {
      documents.push(document);
      return documentLink(document);
    },
  };
  return context;
};

/**
 * Gives each heading a component wrote with `subheading` its depth: one below the heading of the page before it, which
 * the component can't know.
 */
const resolveSubheadings = (tree: Root): void => {
  let depth: Heading['depth'] = 1;
  visit(tree, 'heading', (heading) => {
    if (isSubheading(heading)) {
      heading.depth = Math.min(depth + 1, 6) as Heading['depth'];
      delete heading.data;
    } else {
      depth = heading.depth;
    }
  });
};

/**
 * What a line break of the HTML is in Markdown. In a table cell, which is one line, it stays a `<br>`: a list a cell
 * writes with line breaks keeps its items apart. A paragraph that holds nothing but line breaks is spacing of the page
 * and goes.
 */
const resolveLineBreaks = (tree: Root): void => {
  visit(tree, 'tableCell', (cell) => {
    cell.children = cell.children.map((child) => (child.type === 'break' ? { type: 'html', value: '<br>' } : child));
  });
  visit(tree, 'paragraph', (paragraph, index, parent) => {
    if (parent && index !== undefined && paragraph.children.every((child) => child.type === 'break')) {
      parent.children.splice(index, 1);
      return index;
    }
    return undefined;
  });
};

/** Renders an element tree, with the documents its components bring along. */
export const render = (element: unknown, options: MarkdownOptions): { tree: Root; documents: PageDocument[] } => {
  const documents: PageDocument[] = [];
  const tree: Root = { type: 'root', children: createContext(options, documents).renderChildren(element) };
  resolveSubheadings(tree);
  resolveLineBreaks(tree);
  return { tree, documents };
};

export const renderToMdast = (element: unknown, options: MarkdownOptions): Root => render(element, options).tree;

export const serializeMarkdown = (tree: Root): string => `${toMarkdown(tree, TO_MARKDOWN_OPTIONS).trim()}\n`;

export const renderToMarkdown = (element: unknown, options: MarkdownOptions): string =>
  serializeMarkdown(renderToMdast(element, options));
