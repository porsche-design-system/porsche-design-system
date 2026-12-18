import { describe, expect, it } from 'vitest';
import type { DocsPageExample } from '../../../src/components/examples/examples.contract';
import { pageExampleCode, pageExampleLinks } from '../../../src/components/examples/pageExample.md';
import { serializeMarkdown } from '../../../src/renderer/render';

const OVERLAY: DocsPageExample = {
  id: 'patterns/header/overlay',
  kind: 'pattern',
  title: 'Header: Overlay',
  description: 'A header that overlays the hero.',
  components: ['p-button', 'p-link-pure'],
  files: {
    'index.html': '<html>\n  <body></body>\n</html>\n',
    'main.js': "import './style.css';\n",
    'package.json': '{}\n',
    'style.css': '@import "tailwindcss";\n',
  },
  url: '/examples/patterns/header/overlay/index.html',
  colorSchemes: ['light', 'dark'],
};

const HEADER = { title: 'Header', route: 'patterns/header' } as const;

describe('pageExampleLinks', () => {
  it('links the built page, the code and the components, and hands the code to the output as a file of the example', () => {
    const documents: unknown[] = [];
    const links = pageExampleLinks(OVERLAY, {
      page: HEADER,
      exampleFile: (example, tree) => {
        documents.push({ ...example, tree: tree() });
        return 'document:pattern/patterns/header/overlay';
      },
    });

    expect(serializeMarkdown({ type: 'root', children: [links] })).toBe(
      '- Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)\n' +
        '- Source code: [index.html, style.css, main.js](document:pattern/patterns/header/overlay)\n' +
        '- Components: [`p-button`](/components/button), [`p-link-pure`](/components/link-pure)\n'
    );
    expect(documents).toEqual([
      {
        kind: 'pattern',
        id: 'patterns/header/overlay',
        title: 'Header: Overlay',
        description: 'A header that overlays the hero.',
        url: '/examples/patterns/header/overlay/index.html',
        tree: pageExampleCode(OVERLAY, HEADER),
      },
    ]);
  });

  it('fails for a built page that is not named from the root', () => {
    expect(() =>
      pageExampleLinks({ ...OVERLAY, url: 'examples/x/index.html' }, { exampleFile: () => 'document:x' })
    ).toThrow('from the root');
  });

  it('fails in an output that names no file for the examples of this kind', () => {
    expect(() => pageExampleLinks(OVERLAY, { page: HEADER, exampleFile: () => undefined })).toThrow(
      '"patterns/header/overlay": the code of a pattern is a file of its own, but the output names no file for the examples of this kind.'
    );
  });
});

describe('pageExampleCode', () => {
  it('writes the links of the example and to its setup, then the files of its project the Storefront shows, in the order of its tabs', () => {
    expect(serializeMarkdown(pageExampleCode(OVERLAY, HEADER))).toBe(
      [
        '# Header: Overlay',
        '',
        '- Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)',
        '- Shown on: [Header](/patterns/header)',
        '- Components: [`p-button`](/components/button), [`p-link-pure`](/components/link-pure)',
        '- Color schemes: light and dark',
        '- Setup: [Vanilla JS](/developing/vanilla-js/getting-started) and [Tailwind CSS](/tailwindcss/introduction#setup), with a bundler such as Vite',
        '',
        '**Table of Contents**',
        '',
        '- [index.html](#indexhtml)',
        '- [style.css](#stylecss)',
        '- [main.js](#mainjs)',
        '',
        '## index.html',
        '',
        '```html',
        '<html>',
        '  <body></body>',
        '</html>',
        '```',
        '',
        '## style.css',
        '',
        '```css',
        '@import "tailwindcss";',
        '```',
        '',
        '## main.js',
        '',
        '```js',
        "import './style.css';",
        '```',
        '',
      ].join('\n')
    );
  });

  it('names the light scheme as the only one of an example that declares none', () => {
    const { colorSchemes: _, ...lightOnly } = OVERLAY;

    expect(serializeMarkdown(pageExampleCode(lightOnly, HEADER))).toContain('- Color schemes: light only\n');
  });

  it('fences a file that holds a fence itself with a longer one', () => {
    const withFence = { ...OVERLAY, files: { ...OVERLAY.files, 'index.html': '<!--\n```html\n<p></p>\n```\n-->' } };

    expect(serializeMarkdown(pageExampleCode(withFence, HEADER))).toContain(
      '````html\n<!--\n```html\n<p></p>\n```\n-->\n````\n'
    );
  });

  it('fails for a project that lacks one of the files', () => {
    expect(() => pageExampleCode({ ...OVERLAY, files: { 'index.html': '' } }, HEADER)).toThrow(
      'The project of "patterns/header/overlay" has no style.css, main.js.'
    );
  });
});

describe('pageExampleCode without the page that shows it', () => {
  it('leaves the link to that page out', () => {
    expect(serializeMarkdown(pageExampleCode(OVERLAY))).not.toContain('Shown on');
  });
});
