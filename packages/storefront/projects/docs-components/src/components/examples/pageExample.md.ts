import type { List, ListItem, PhrasingContent, Root, RootContent } from 'mdast';
import type { MarkdownContext } from '../../renderer/define';
import { tableOfContents } from '../structure/TableOfContents/TableOfContents.md';
import type { DocsPageExample } from './examples.contract';
import { EXAMPLE_CODE_FILES } from './WebsiteViewer/WebsiteViewer.contract';

/**
 * A pattern or template in Markdown, in two parts. The page that shows it gets its description and links
 * (`pageExampleLinks`). Its code is a document of its own, which the page brings along and those
 * links lead to: inline, the code of a page's examples exceeds what fetch tools pass on unabridged, Forms with about
 * 80,000 characters, Personalized Mailing with about 120,000.
 */

const text = (value: string): PhrasingContent => ({ type: 'text', value });

const link = (url: string, ...children: PhrasingContent[]): PhrasingContent => ({ type: 'link', url, children });

const item = (label: string, ...children: PhrasingContent[]): ListItem => ({
  type: 'listItem',
  spread: false,
  children: [{ type: 'paragraph', children: [text(`${label}: `), ...children] }],
});

const list = (...children: ListItem[]): List => ({ type: 'list', ordered: false, spread: false, children });

/** The built page of an example, from the root. */
const builtPage = ({ id, url }: DocsPageExample): `/${string}` => {
  if (!url.startsWith('/')) {
    throw new Error(`The built page of "${id}" is expected at a path from the root: ${url}`);
  }
  return url as `/${string}`;
};

const liveItem = (example: DocsPageExample): ListItem => item('Live', link(builtPage(example), text(example.title)));

/** Each component by its tag name, linking its page: `p-button` → `/components/button`. */
const componentsItem = ({ components }: DocsPageExample): ListItem =>
  item(
    'Components',
    ...components.flatMap((tagName, index) => [
      ...(index > 0 ? [text(', ')] : []),
      link(`/components/${tagName.replace(/^p-/, '')}`, { type: 'inlineCode', value: tagName }),
    ])
  );

/**
 * The code of a pattern or template as a document of its own: its built page, the page that shows it, its components
 * and color schemes, where its setup is described, then the files of its project the Storefront shows, complete.
 *
 * @param shownOn the page that shows the example, if it is known.
 */
export const pageExampleCode = (example: DocsPageExample, shownOn?: { route: string; title: string }): Root => {
  const { id, title, files, colorSchemes = ['light'] } = example;
  const missing = EXAMPLE_CODE_FILES.filter(({ file }) => files[file] === undefined);
  if (missing.length > 0) {
    throw new Error(`The project of "${id}" has no ${missing.map(({ file }) => file).join(', ')}.`);
  }

  const children: RootContent[] = [
    { type: 'heading', depth: 1, children: [text(title)] },
    list(
      liveItem(example),
      ...(shownOn ? [item('Shown on', link(`/${shownOn.route}`, text(shownOn.title)))] : []),
      componentsItem(example),
      item('Color schemes', text(colorSchemes.length > 1 ? colorSchemes.join(' and ') : `${colorSchemes[0]} only`)),
      // The files below are those of a Vite project, whose setup the Storefront shows in StackBlitz only.
      item(
        'Setup',
        link('/developing/vanilla-js/getting-started', text('Vanilla JS')),
        text(' and '),
        link('/tailwindcss/introduction#setup', text('Tailwind CSS')),
        text(', with a bundler such as Vite')
      )
    ),
    ...tableOfContents(EXAMPLE_CODE_FILES.map(({ file }) => file)),
    ...EXAMPLE_CODE_FILES.flatMap(({ file, language }): RootContent[] => [
      { type: 'heading', depth: 2, children: [text(file)] },
      { type: 'code', lang: language, value: files[file].trimEnd() },
    ]),
  ];
  return { type: 'root', children };
};

/**
 * What a page shows of a pattern or template below its description: links to its built page and to its code, and the
 * components it is built from. Its code is a file of its own, which the page brings along as a document, so the output
 * has to name where it writes the examples of this kind (`examples` of its definition).
 *
 * @example
 * - Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)
 * - Source code: [index.html, style.css, main.js](document:pattern/patterns/header/overlay)
 * - Components: [`p-button`](/components/button), [`p-crest`](/components/crest)
 */
export const pageExampleLinks = (
  example: DocsPageExample,
  { exampleFile, page }: Pick<MarkdownContext, 'exampleFile' | 'page'>
): List => {
  const code = exampleFile(
    {
      kind: example.kind,
      id: example.id,
      title: example.title,
      description: example.description,
      url: builtPage(example),
    },
    () => pageExampleCode(example, page)
  );
  if (!code) {
    throw new Error(
      `"${example.id}": the code of a ${example.kind} is a file of its own, but the output names no file for the examples of this kind.`
    );
  }
  return list(
    liveItem(example),
    item('Source code', link(code, text(EXAMPLE_CODE_FILES.map(({ file }) => file).join(', ')))),
    componentsItem(example)
  );
};
