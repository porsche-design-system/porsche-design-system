import { describe, expect, it } from 'vitest';
import {
  declareMarkdownComponent,
  defineMarkdownComponent,
  MDX_CONTENT,
  type PageDocument,
  subheading,
} from '../../../src/renderer/define';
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

  it('fails for a component whose Markdown implementation is still to come', () => {
    const Pending = declareMarkdownComponent<object>('Pending');

    expect(() => renderToMarkdown(jsx(Pending, {}), options)).toThrow(
      'Component "Pending" in MDX has no Markdown implementation yet.'
    );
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
  it('returns the documents the components bring along, each linked by the URL attaching it returns', () => {
    const document: PageDocument = {
      kind: 'example-code',
      id: 'x',
      title: 'X',
      url: '/x/index.html',
      tree: { type: 'root', children: [] },
    };
    const Attaching = defineMarkdownComponent<object>('Attaching', (_props, { attach, page }) => [
      {
        type: 'paragraph',
        children: [{ type: 'link', url: attach(document), children: [{ type: 'text', value: page?.title ?? '' }] }],
      },
    ]);
    const { tree, documents } = render(jsx(Attaching, {}), {
      ...options,
      page: { route: 'patterns/x', title: 'X page' },
    });

    expect(documents).toEqual([document]);
    expect(tree.children).toEqual([
      {
        type: 'paragraph',
        children: [{ type: 'link', url: 'document:example-code/x', children: [{ type: 'text', value: 'X page' }] }],
      },
    ]);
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
