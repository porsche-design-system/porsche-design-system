import type { List, ListItem, PhrasingContent, Root, RootContent } from 'mdast';
import { tableOfContents } from '../structure/TableOfContents/TableOfContents';
import type { DocsPageExample } from './types';
import { EXAMPLE_CODE_FILES } from './WebsiteViewer/data';

/**
 * A pattern or template in Markdown, in two parts. The page that shows it gets its description and links
 * (`pageExampleLinks`); its code gets a file of its own next to its built page (`pageExampleCode`), which those links
 * lead to. Inline, the code of a page's examples exceeds what fetch tools pass on unabridged: Forms about 80,000
 * characters, Personalized Mailing about 120,000.
 */

const BUILT_PAGE = /\/index\.html$/;

/**
 * Where the code of a pattern or template is written, next to its built page:
 * `/examples/patterns/header/overlay/index.html` → `/examples/patterns/header/overlay.md`.
 */
export const getPageExampleCodePath = ({ id, url }: Pick<DocsPageExample, 'id' | 'url'>): `/${string}` => {
  if (!url.startsWith('/') || !BUILT_PAGE.test(url)) {
    throw new Error(`The built page of "${id}" is expected at a path from the root ending in /index.html: ${url}`);
  }
  return url.replace(BUILT_PAGE, '.md') as `/${string}`;
};

const text = (value: string): PhrasingContent => ({ type: 'text', value });

const link = (url: string, ...children: PhrasingContent[]): PhrasingContent => ({ type: 'link', url, children });

const item = (label: string, ...children: PhrasingContent[]): ListItem => ({
  type: 'listItem',
  spread: false,
  children: [{ type: 'paragraph', children: [text(`${label}: `), ...children] }],
});

const list = (...children: ListItem[]): List => ({ type: 'list', ordered: false, spread: false, children });

const liveItem = ({ title, url }: DocsPageExample): ListItem => item('Live', link(url, text(title)));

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
 * What a page shows of a pattern or template below its description: links to its built page and to its code, and the
 * components it is built from.
 *
 * @example
 * - Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)
 * - Source code: [examples/patterns/header/overlay.md](/examples/patterns/header/overlay.md)
 * - Components: [`p-button`](/components/button), [`p-crest`](/components/crest)
 */
export const pageExampleLinks = (example: DocsPageExample): List => {
  const codePath = getPageExampleCodePath(example);
  return list(liveItem(example), item('Source code', link(codePath, text(codePath.slice(1)))), componentsItem(example));
};

/**
 * The code of a pattern or template as a document of its own: its built page, the page that shows it, its components
 * and color schemes, then the files of its project the Storefront shows, complete.
 *
 * @param example with the media in its files as the destination serves them.
 * @param shownOn the page that shows the example, by its route from the root.
 */
export const pageExampleCode = (example: DocsPageExample, shownOn: { title: string; route: `/${string}` }): Root => {
  const { id, title, files, colorSchemes = ['light'] } = example;
  const missing = EXAMPLE_CODE_FILES.filter(({ file }) => files[file] === undefined);
  if (missing.length > 0) {
    throw new Error(`The project of "${id}" has no ${missing.map(({ file }) => file).join(', ')}.`);
  }

  const children: RootContent[] = [
    { type: 'heading', depth: 1, children: [text(title)] },
    list(
      liveItem(example),
      item('Shown on', link(shownOn.route, text(shownOn.title))),
      componentsItem(example),
      item('Color schemes', text(colorSchemes.length > 1 ? colorSchemes.join(' and ') : `${colorSchemes[0]} only`))
    ),
    ...tableOfContents(EXAMPLE_CODE_FILES.map(({ file }) => file)),
    ...EXAMPLE_CODE_FILES.flatMap(({ file, language }): RootContent[] => [
      { type: 'heading', depth: 2, children: [text(file)] },
      { type: 'code', lang: language, value: files[file].trimEnd() },
    ]),
  ];
  return { type: 'root', children };
};
