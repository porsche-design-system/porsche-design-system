import { describe, expect, it } from 'vitest';
import { getComponentPaths, getReactAliases } from '../../../src/aliases.mjs';
import { DependencyList } from '../../../src/components/content/DependencyList';
import { DownloadList } from '../../../src/components/content/DownloadList';
import { Flag } from '../../../src/components/content/Flag';
import { Notification } from '../../../src/components/content/Notification';
import { Example } from '../../../src/components/examples/Example';
import type { DocsPageExample } from '../../../src/components/examples/types';
import { WebsiteViewer } from '../../../src/components/examples/WebsiteViewer';
import { ComponentStory } from '../../../src/components/playground/ComponentStory';
import { ElementInternalsComponents } from '../../../src/components/reference/ElementInternalsComponents';
import { getElementInternalsTagNames } from '../../../src/components/reference/ElementInternalsComponents/data';
import { PartialDocs } from '../../../src/components/reference/PartialDocs';
import { SubsectionHeading } from '../../../src/components/structure/SubsectionHeading';
import { TableOfContents } from '../../../src/components/structure/TableOfContents';
import { OpenBugTemplateInStackBlitz } from '../../../src/components/widgets/OpenBugTemplateInStackBlitz';
import { Pangram } from '../../../src/components/widgets/Pangram';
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

describe('DownloadList', () => {
  it('renders a list of links to the files', () => {
    const items = [{ href: '/assets/compulsory-statement.txt', label: 'Compulsory Statement' }] as const;

    expect(renderToMarkdown(jsx(DownloadList, { items: [...items] }), react)).toBe(
      '- [Compulsory Statement](/assets/compulsory-statement.txt)\n'
    );
  });
});

describe('Flag', () => {
  it('renders nothing, so a heading keeps only its text', () => {
    expect(renderToMarkdown(jsx('h3', { children: [jsx(Flag, { name: 'gb' }), ' Latin'] }), react)).toBe('### Latin\n');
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

describe('SubsectionHeading', () => {
  it('renders a ### heading with its inline content', () => {
    const tree = jsx(SubsectionHeading, { children: ['Call to ', jsx('code', { children: 'Action' })] });

    expect(renderToMarkdown(tree, react)).toBe('### Call to `Action`\n');
  });
});

describe('ComponentStory', () => {
  const story = { generator: () => [{ tag: 'p-button' as const, children: ['Save'] }] };

  it("renders the story's code for the framework, fenced by the extension of its file", () => {
    const markdown = (framework: 'vanilla-js' | 'angular' | 'react' | 'vue') =>
      renderToMarkdown(jsx(ComponentStory, { story }), { framework });

    expect(markdown('vanilla-js')).toMatch(/^```html\n[\s\S]*<p-button>\n\s*Save\n\s*<\/p-button>/);
    expect(markdown('angular')).toMatch(/^```ts\n/);
    expect(markdown('react')).toMatch(/^```tsx\n[\s\S]*<PButton>/);
    expect(markdown('vue')).toMatch(/^```vue\n/);
  });

  it('renders nothing without its code block', () => {
    expect(renderToMarkdown(jsx(ComponentStory, { story, showCodeBlock: false }), react)).toBe('\n');
  });
});

describe('ElementInternalsComponents', () => {
  it('renders the tag names as inline code within the sentence', () => {
    const tagNames = getElementInternalsTagNames();
    const tree = jsx('p', { children: ['Affected Components: ', jsx(ElementInternalsComponents, {})] });

    expect(tagNames).toContain('p-checkbox');
    expect(renderToMarkdown(tree, react)).toBe(
      `Affected Components: ${tagNames.map((tagName) => `\`${tagName}\``).join(', ')}\n`
    );
  });
});

describe('PartialDocs', () => {
  const frameworks = ['vanilla-js', 'angular', 'react', 'vue', 'next'] as const;
  /** A value per framework that names it, as the Storefront passes the usage, the calls and the lines. */
  const perFramework = (value: string) =>
    Object.fromEntries(frameworks.map((framework) => [framework, `${value} for ${framework}`])) as Record<
      (typeof frameworks)[number],
      string
    >;
  const fontLinks = {
    name: 'getFontLinks',
    usage: perFramework('usage'),
    alternatives: [{ name: 'Force using China CDN', call: perFramework('call'), line: perFramework('line') }],
    partialCalls: [{ params: [] }, { comment: 'Force using China CDN', params: [{ key: 'cdn', value: 'cn' }] }],
  } as const;
  const partial = jsx(PartialDocs, { partial: fontLinks });
  const fence = (lang: string, code: string) => `\`\`\`${lang}\n${code}\n\`\`\`\n`;
  const note =
    'The output of `getFontLinks()` contains hashed file names, which change with every release: generate it at build ' +
    'time, as shown, and never copy it into your code.\n';
  const alternatives =
    '\n### Alternatives\n\n' +
    'The same usage with other options: the call that changes, and the line of the usage that holds it.\n\n';

  it('renders the usage for the framework, then the call and the line each alternative changes, without the output', () => {
    expect(renderToMarkdown(partial, { framework: 'vue' })).toBe(
      `${fence('ts', 'usage for vue')}\n${note}${alternatives}` +
        `Force using China CDN: \`call for vue\`\n\n${fence('ts', 'line for vue')}`
    );
    expect(renderToMarkdown(partial, { framework: 'vanilla-js' })).toBe(
      `${fence('html', 'usage for vanilla-js')}\n${note}${alternatives}` +
        `Force using China CDN: \`call for vanilla-js\`\n\n${fence('json', 'line for vanilla-js')}`
    );
  });

  it('renders the usage and the alternatives for Next.js after those for React', () => {
    expect(renderToMarkdown(partial, react)).toBe(
      `${fence('html', 'usage for react')}\nWith Next.js:\n\n${fence('tsx', 'usage for next')}\n${note}${alternatives}` +
        `Force using China CDN: \`call for react\`\n\n${fence('html', 'line for react')}\n` +
        `With Next.js: \`call for next\`\n\n${fence('tsx', 'line for next')}`
    );
  });

  it('renders no alternatives for a partial without them', () => {
    expect(
      renderToMarkdown(jsx(PartialDocs, { partial: { ...fontLinks, alternatives: [] } }), { framework: 'vue' })
    ).toBe(`${fence('ts', 'usage for vue')}\n${note}`);
  });
});

const OVERLAY: DocsPageExample = {
  id: 'patterns/header/overlay',
  kind: 'pattern',
  title: 'Header: Overlay',
  description: 'A header that overlays the hero.',
  components: ['p-button', 'p-link-pure'],
  files: { 'index.html': '<html></html>\n', 'style.css': '', 'main.js': '' },
  url: '/examples/patterns/header/overlay/index.html',
};

const OVERLAY_LINKS =
  '- Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)\n' +
  '- Source code: [index.html, style.css, main.js](document:example-code/patterns/header/overlay)\n' +
  '- Components: [`p-button`](/components/button), [`p-link-pure`](/components/link-pure)\n';

describe('WebsiteViewer', () => {
  const demo = jsx(WebsiteViewer, {
    sourceCodePath: 'frameworks/react',
    viewPath: 'react',
    title: 'React: Demo application',
  });

  it('links a demo app and its source of the major version described', () => {
    expect(renderToMarkdown(demo, { ...react, version: '4.12.0' })).toBe(
      '- Live: [React: Demo application](https://porsche-design-system.github.io/examples/v4/react)\n' +
        '- Source code: [frameworks/react](https://github.com/porsche-design-system/examples/tree/v4/frameworks/react)\n'
    );
  });

  it('fails without the version', () => {
    expect(() => renderToMarkdown(demo, react)).toThrow('render with the `version` option');
  });

  it('links the built page, the code and the components of a pattern or template', () => {
    expect(renderToMarkdown(jsx(WebsiteViewer, { example: OVERLAY, src: '/v4/x', mediaPath: '/v4/y' }), react)).toBe(
      OVERLAY_LINKS
    );
  });
});

describe('Example', () => {
  it('renders the description of a pattern or template, followed by its links', () => {
    expect(renderToMarkdown(jsx(Example, { example: OVERLAY }), react)).toBe(
      `A header that overlays the hero.\n\n${OVERLAY_LINKS}`
    );
  });

  it('fails for a story or a framework example, which have no Markdown implementation yet', () => {
    const story = { id: 'components/button/form', kind: 'story', title: 'Form', code: {} } as never;

    expect(() => renderToMarkdown(jsx(Example, { example: story }), react)).toThrow(
      'no Markdown implementation for stories and framework examples yet ("components/button/form")'
    );
  });
});

describe('Pangram', () => {
  it('renders nothing, as it only shows how a font looks', () => {
    expect(renderToMarkdown(jsx(Pangram, { lang: 'en' }), react)).toBe('\n');
  });
});

describe('OpenBugTemplateInStackBlitz', () => {
  it('points to the HTML page, which opens the template', () => {
    expect(renderToMarkdown(jsx(OpenBugTemplateInStackBlitz, {}), react)).toBe(
      'The template opens from the HTML page this file mirrors, the `url` of its frontmatter.\n'
    );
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
