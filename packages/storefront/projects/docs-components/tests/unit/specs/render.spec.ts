import { describe, expect, it } from 'vitest';
import { defineMarkdownComponent, MDX_CONTENT, type PageDocument, subheading } from '../../../src/renderer/define';
import { Fragment, jsx } from '../../../src/renderer/jsx-runtime';
import { render, renderToMarkdown } from '../../../src/renderer/render';

const options = { framework: 'react' } as const;

const Callout = defineMarkdownComponent<{ heading: string; children?: unknown }>(
  'Callout',
  ({ heading, children }, { renderChildren }) => [
    { type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: heading }] }] },
    ...renderChildren(children),
  ]
);
const Hidden = defineMarkdownComponent<object>('Hidden', () => []);

describe('renderToMarkdown', () => {
  it('converts the HTML elements MDX emits for Markdown syntax', () => {
    const tree = jsx(Fragment, {
      children: [
        jsx('h2', { children: 'Step 1' }),
        jsx('p', { children: ['Install the ', jsx('code', { children: 'components-react' }), ' package.'] }),
        jsx('pre', { children: jsx('code', { className: 'language-bash', children: 'npm install\n' }) }),
      ],
    });

    expect(renderToMarkdown(tree, options)).toBe(
      '## Step 1\n\nInstall the `components-react` package.\n\n```bash\nnpm install\n```\n'
    );
  });

  it('renders registered components and their nested children', () => {
    const tree = jsx(Callout, {
      heading: 'Note',
      children: jsx('p', { children: ['See ', jsx('a', { href: '/partials/', children: 'Partials' }), '.'] }),
    });

    expect(renderToMarkdown(tree, options)).toBe('**Note**\n\nSee [Partials](/partials/).\n');
  });

  it('renders nothing for a component whose Markdown is empty', () => {
    const tree = jsx(Fragment, { children: [jsx(Hidden, {}), jsx('p', { children: 'Kept' })] });

    expect(renderToMarkdown(tree, options)).toBe('Kept\n');
  });

  it('renders composed MDX content', () => {
    const fragment = () => jsx('p', { children: 'Composed' });
    (fragment as unknown as Record<symbol, boolean>)[MDX_CONTENT] = true;

    expect(renderToMarkdown(jsx(fragment, {}), options)).toBe('Composed\n');
  });

  it('fails for a component that is not registered', () => {
    const PTag = () => null;

    expect(() => renderToMarkdown(jsx(PTag, {}), options)).toThrow('Unregistered component "PTag" in MDX');
  });

  it('names forwardRef components in the error', () => {
    const PTag = { $$typeof: Symbol.for('react.forward_ref'), render: function PTag() {} };

    expect(() => renderToMarkdown(jsx(PTag as never, {}), options)).toThrow('Unregistered component "PTag" in MDX');
  });

  it('fails for an HTML element that is not allowed', () => {
    expect(() => renderToMarkdown(jsx('button', { children: 'Click' }), options)).toThrow(
      'HTML element <button> is not allowed in MDX'
    );
  });
});

describe('render', () => {
  const document: PageDocument = {
    kind: 'pattern',
    id: 'x',
    title: 'X',
    url: '/x/index.html',
    tree: { type: 'root', children: [] },
  };
  const { tree: documentTree, ...example } = document;
  const Showing = defineMarkdownComponent<object>('Showing', (_props, { exampleFile, page }) => [
    {
      type: 'paragraph',
      children: [
        {
          type: 'link',
          url: exampleFile(example, () => documentTree) ?? 'inline',
          children: [{ type: 'text', value: page?.title ?? '' }],
        },
      ],
    },
  ]);
  const link = (url: string) => [
    { type: 'paragraph', children: [{ type: 'link', url, children: [{ type: 'text', value: 'X page' }] }] },
  ];
  const page = { route: 'patterns/x', title: 'X page' };

  it('returns the examples of the kinds the output writes as files, each linked as a document', () => {
    const { tree, documents } = render(jsx(Showing, {}), { ...options, page, exampleFiles: ['pattern'] });

    expect(documents).toEqual([document]);
    expect(tree.children).toEqual(link('document:pattern/x'));
  });

  it('returns no file for an example of another kind, which the component writes inline', () => {
    for (const exampleFiles of [undefined, ['template']]) {
      const { tree, documents } = render(jsx(Showing, {}), { ...options, page, exampleFiles });

      expect(documents).toEqual([]);
      expect(tree.children).toEqual(link('inline'));
    }
  });
});

describe('subheading', () => {
  const Part = defineMarkdownComponent<{ title: string }>('Part', ({ title }) => [
    subheading([{ type: 'text', value: title }]),
  ]);

  it('is one level below the heading before it, wherever that heading is written', () => {
    const tree = jsx(Fragment, {
      children: [
        jsx('h1', { children: 'Page' }),
        jsx(Part, { title: 'Below the page' }),
        jsx('h3', { children: 'Section' }),
        jsx(Part, { title: 'Below the section' }),
        jsx(Part, { title: 'Next to it' }),
      ],
    });

    expect(renderToMarkdown(tree, options)).toBe(
      '# Page\n\n## Below the page\n\n### Section\n\n#### Below the section\n\n#### Next to it\n'
    );
  });

  it('stays within the six levels of Markdown', () => {
    const tree = jsx(Fragment, { children: [jsx('h6', { children: 'Deep' }), jsx(Part, { title: 'Deeper' })] });

    expect(renderToMarkdown(tree, options)).toBe('###### Deep\n\n###### Deeper\n');
  });
});

describe('a component that renders text', () => {
  const Name = defineMarkdownComponent<object>('Name', () => [{ type: 'text', value: 'react' }]);

  it('joins the text around it, in a sentence and in inline code', () => {
    const tree = jsx('p', {
      children: ['Install ', jsx('code', { children: ['components-', jsx(Name, {})] }), ' for ', jsx(Name, {}), '.'],
    });

    expect(renderToMarkdown(tree, options)).toBe('Install `components-react` for react.\n');
  });
});

describe('line breaks', () => {
  it('stay in a table cell, which is one line', () => {
    const cell = (children: unknown) => jsx('td', { children });
    const tree = jsx('table', {
      children: [
        jsx('thead', {
          children: jsx('tr', { children: [jsx('th', { children: 'Key' }), jsx('th', { children: 'Function' })] }),
        }),
        jsx('tbody', {
          children: jsx('tr', {
            children: [cell('Tab'), cell(['- Moves focus.', jsx('br', {}), '- Activates the tab.'])],
          }),
        }),
      ],
    });

    expect(renderToMarkdown(tree, options)).toContain('| Tab | - Moves focus.<br>- Activates the tab. |');
  });

  it('go where a paragraph holds nothing else, which is spacing of the page', () => {
    const tree = jsx(Fragment, {
      children: [
        jsx('p', { children: 'Before' }),
        jsx('p', { children: [jsx('br', {}), jsx('br', {})] }),
        jsx('p', { children: 'After' }),
      ],
    });

    expect(renderToMarkdown(tree, options)).toBe('Before\n\nAfter\n');
  });
});
