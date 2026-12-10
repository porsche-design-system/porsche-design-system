import type { DocsPageExample } from '../../../src/components/examples/examples.contract';

export const majorVersion = 4;

/** A pattern as a page imports it from `@porsche-design-system/examples`. */
export const overlay: DocsPageExample = {
  id: 'patterns/header/overlay',
  kind: 'pattern',
  title: 'Header: Overlay',
  description: 'A header that overlays the hero.',
  components: ['p-button'],
  files: {
    'index.html': '<img src="/examples/media/911.webp" alt="" />\n',
    'main.js': "import './style.css';\n",
    'style.css': '@import "tailwindcss";\n',
  },
  url: '/examples/patterns/header/overlay/index.html',
};
