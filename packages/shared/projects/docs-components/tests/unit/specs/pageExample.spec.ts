import { describe, expect, it } from 'vitest';
import { getPageExampleCodePath, pageExampleCode } from '../../../src/components/examples/pageExample';
import type { DocsPageExample } from '../../../src/components/examples/types';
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

const HEADER = { title: 'Header', route: '/patterns/header' } as const;

describe('getPageExampleCodePath', () => {
  it('places the code next to the built page', () => {
    expect(getPageExampleCodePath(OVERLAY)).toBe('/examples/patterns/header/overlay.md');
  });

  it('fails for a built page that is no index.html below the root', () => {
    expect(() => getPageExampleCodePath({ id: 'x', url: '/examples/x.html' })).toThrow('ending in /index.html');
    expect(() => getPageExampleCodePath({ id: 'x', url: 'examples/x/index.html' })).toThrow('from the root');
  });
});

describe('pageExampleCode', () => {
  it('writes the links of the example, then the files of its project the Storefront shows, in the order of its tabs', () => {
    expect(serializeMarkdown(pageExampleCode(OVERLAY, HEADER))).toBe(
      [
        '# Header: Overlay',
        '',
        '- Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)',
        '- Shown on: [Header](/patterns/header)',
        '- Components: [`p-button`](/components/button), [`p-link-pure`](/components/link-pure)',
        '- Color schemes: light and dark',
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
