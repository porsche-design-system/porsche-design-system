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
  it('renders links to the anchors of the headings under a bold label', () => {
    const tree = jsx(Fragment, {
      children: [
        jsx(TableOfContents, { headings: ['Quick start', 'Step 1: Install'] }),
        jsx('h2', { children: 'Quick start' }),
      ],
    });

    expect(renderToMarkdown(tree, react)).toBe(
      '**Table of Contents**\n\n- [Quick start](#quick-start)\n- [Step 1: Install](#step-1-install)\n\n## Quick start\n'
    );
  });

  it('renders nothing without headings', () => {
    expect(renderToMarkdown(jsx(TableOfContents, { headings: [] }), react)).toBe('\n');
  });
});

describe('getReactAliases', () => {
  it('maps every component to the folder of the same path', () => {
    const components = getComponentPaths();

    expect(components).toContain('content/Notification');
    expect(getReactAliases('./src/components/mdx')).toEqual(
      Object.fromEntries(
        components.map((component) => [
          `@porsche-design-system/docs-components/${component}`,
          `./src/components/mdx/${component}/index.ts`,
        ])
      )
    );
  });
});
