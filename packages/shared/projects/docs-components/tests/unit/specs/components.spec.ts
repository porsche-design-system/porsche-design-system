import { describe, expect, it } from 'vitest';
import { getComponentPaths, getReactAliases } from '../../../src/aliases.mjs';
import { DependencyList } from '../../../src/components/content/DependencyList';
import { Notification } from '../../../src/components/content/Notification';
import { TableOfContents } from '../../../src/components/structure/TableOfContents';
import { Fragment, jsx } from '../../../src/renderer/jsx-runtime';
import { renderToMarkdown } from '../../../src/renderer/render';

const react = { framework: 'react' } as const;

describe('Notification', () => {
  it('renders a blockquote under its heading in bold', () => {
    const tree = jsx(Notification, {
      heading: 'Note',
      children: jsx('p', { children: ['See ', jsx('a', { href: '/partials', children: 'Partials' }), '.'] }),
    });

    expect(renderToMarkdown(tree, react)).toBe('> **Note**\n>\n> See [Partials](/partials).\n');
  });

  it('renders only for its frameworks', () => {
    const tree = jsx(Notification, { frameworks: ['vue'], children: jsx('p', { children: 'Vue only' }) });

    expect(renderToMarkdown(tree, react)).toBe('\n');
    expect(renderToMarkdown(tree, { framework: 'vue' })).toBe('> Vue only\n');
  });
});

describe('DependencyList', () => {
  it('renders a list of specifiers', () => {
    expect(renderToMarkdown(jsx(DependencyList, { items: ['vite@8', 'react@19'] }), react)).toBe(
      '- `vite@8`\n- `react@19`\n'
    );
  });
});

describe('TableOfContents', () => {
  it('renders nothing, as the headings are the structure', () => {
    const tree = jsx(Fragment, {
      children: [jsx(TableOfContents, { headings: ['Quick start'] }), jsx('h2', { children: 'Quick start' })],
    });

    expect(renderToMarkdown(tree, react)).toBe('## Quick start\n');
  });
});

describe('getReactAliases', () => {
  it('maps every component to the folder of the same path', () => {
    expect(getComponentPaths()).toEqual([
      'content/DependencyList',
      'content/Notification',
      'structure/TableOfContents',
    ]);
    expect(getReactAliases('./src/components/mdx')).toEqual({
      '@porsche-design-system/docs-components/content/DependencyList':
        './src/components/mdx/content/DependencyList/index.ts',
      '@porsche-design-system/docs-components/content/Notification':
        './src/components/mdx/content/Notification/index.ts',
      '@porsche-design-system/docs-components/structure/TableOfContents':
        './src/components/mdx/structure/TableOfContents/index.ts',
    });
  });
});
