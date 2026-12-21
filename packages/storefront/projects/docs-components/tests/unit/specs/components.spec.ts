import { ICON_NAMES } from '@porsche-design-system/icons';
import { describe, expect, it } from 'vitest';
import { Code } from '../../../src/components/content/Code/Code.md';
import { ContentCallout } from '../../../src/components/content/ContentCallout/ContentCallout.md';
import { ContentTab, ContentTabs } from '../../../src/components/content/ContentTabs/ContentTabs.md';
import { DependencyList } from '../../../src/components/content/DependencyList/DependencyList.md';
import { DownloadList } from '../../../src/components/content/DownloadList/DownloadList.md';
import { Flag } from '../../../src/components/content/Flag/Flag.md';
import { Notification } from '../../../src/components/content/Notification/Notification.md';
import { PromptBox } from '../../../src/components/content/PromptBox/PromptBox.md';
import { A11yIntegrationExamples } from '../../../src/components/examples/A11yIntegrationExamples/A11yIntegrationExamples.md';
import { Example } from '../../../src/components/examples/Example/Example.md';
import type { DocsCodeExample, DocsPageExample } from '../../../src/components/examples/examples.contract';
import { WebsiteViewer } from '../../../src/components/examples/WebsiteViewer/WebsiteViewer.md';
import { normalizeCodeBlock } from '../../../src/components/framework/FrameworkCodeBlock/FrameworkCodeBlock.contract';
import { FrameworkCodeBlock } from '../../../src/components/framework/FrameworkCodeBlock/FrameworkCodeBlock.md';
import { FrameworkLink } from '../../../src/components/framework/FrameworkLink/FrameworkLink.md';
import {
  FrameworkName,
  FrameworkPackage,
  FrameworkSkill,
} from '../../../src/components/framework/FrameworkName/FrameworkName.md';
import { FrameworkOnly } from '../../../src/components/framework/FrameworkOnly/FrameworkOnly.md';
import { FrameworkTabs } from '../../../src/components/framework/FrameworkTabs/FrameworkTabs.md';
import { ComponentStory } from '../../../src/components/playground/ComponentStory/ComponentStory.md';
import { Configurator } from '../../../src/components/playground/Configurator/Configurator.md';
import { ColorSchemeClassesTable } from '../../../src/components/reference/ColorSchemeClassesTable/ColorSchemeClassesTable.md';
import { ComponentApi } from '../../../src/components/reference/ComponentApi/ComponentApi.md';
import { ComponentOverview } from '../../../src/components/reference/ComponentOverview/ComponentOverview.md';
import { CssVariablesTable } from '../../../src/components/reference/CssVariablesTable/CssVariablesTable.md';
import { getElementInternalsTagNames } from '../../../src/components/reference/ElementInternalsComponents/ElementInternalsComponents.contract';
import { ElementInternalsComponents } from '../../../src/components/reference/ElementInternalsComponents/ElementInternalsComponents.md';
import { PartialDocs } from '../../../src/components/reference/PartialDocs/PartialDocs.md';
import { ScssMixinsTable } from '../../../src/components/reference/ScssMixinsTable/ScssMixinsTable.md';
import { ScssVariablesTable } from '../../../src/components/reference/ScssVariablesTable/ScssVariablesTable.md';
import { StylesheetViewer } from '../../../src/components/reference/StylesheetViewer/StylesheetViewer.md';
import { StylesTable } from '../../../src/components/reference/StylesTable/StylesTable.md';
import { TailwindUtilitiesTable } from '../../../src/components/reference/TailwindUtilitiesTable/TailwindUtilitiesTable.md';
import { TailwindVariablesTable } from '../../../src/components/reference/TailwindVariablesTable/TailwindVariablesTable.md';
import { TokensTable } from '../../../src/components/reference/TokensTable/TokensTable.md';
import { ComponentStatus } from '../../../src/components/structure/ComponentStatus/ComponentStatus.md';
import { MarkdownOnly } from '../../../src/components/structure/MarkdownOnly/MarkdownOnly.md';
import { StorefrontOnly } from '../../../src/components/structure/StorefrontOnly/StorefrontOnly.md';
import { SubsectionHeading } from '../../../src/components/structure/SubsectionHeading/SubsectionHeading.md';
import { TableOfContents } from '../../../src/components/structure/TableOfContents/TableOfContents.md';
import { BrowserSupport } from '../../../src/components/widgets/BrowserSupport/BrowserSupport.md';
import { OpenBugTemplateInStackBlitz } from '../../../src/components/widgets/OpenBugTemplateInStackBlitz/OpenBugTemplateInStackBlitz.md';
import { Pangram } from '../../../src/components/widgets/Pangram/Pangram.md';
import { SKILL_FACTS_NOTE } from '../../../src/components/widgets/SkillFacts/SkillFacts.contract';
import { SkillFacts } from '../../../src/components/widgets/SkillFacts/SkillFacts.md';
import { MDX_CONTENT } from '../../../src/renderer/define';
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

describe('FrameworkOnly', () => {
  it('renders its content for its frameworks only, as it is', () => {
    const tree = jsx(Fragment, {
      children: [
        jsx('p', { children: 'Before.' }),
        jsx(FrameworkOnly, {
          frameworks: ['vue', 'angular'],
          children: jsx('ul', { children: jsx('li', { children: 'Bind a property.' }) }),
        }),
      ],
    });

    expect(renderToMarkdown(tree, react)).toBe('Before.\n');
    expect(renderToMarkdown(tree, { framework: 'vue' })).toBe('Before.\n\n- Bind a property.\n');
    expect(renderToMarkdown(tree, { framework: 'angular' })).toBe('Before.\n\n- Bind a property.\n');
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

  it('renders nothing for a preview without its code, which has no counterpart in Markdown', () => {
    const preview = {
      generator: () => [
        { tag: 'div' as const, children: [{ tag: 'p' as const, children: ['border-radius: $radius-xs;'] }] },
      ],
    };

    expect(renderToMarkdown(jsx(ComponentStory, { story: preview, showCodeBlock: false }), react)).toBe('\n');
  });
});

describe('Code', () => {
  it('renders inline code, within the sentence or table cell that uses it', () => {
    const tree = jsx('p', {
      children: ['Use ', jsx(Code, { variant: 'nowrap', children: '@mixin cjk-font-family()' }), '.'],
    });

    expect(renderToMarkdown(tree, react)).toBe('Use `@mixin cjk-font-family()`.\n');
  });
});

describe('the tables of the meta packages', () => {
  const table = (...rows: string[]) => `${rows.join('\n')}\n`;

  it('TokensTable lists the tokens with their descriptions and values', () => {
    const meta = { blurFrosted: { name: 'blurFrosted', value: 'blur(32px)', description: 'A **frosted** blur.' } };

    expect(renderToMarkdown(jsx(TokensTable, { meta, showColorSwatch: true }), react)).toBe(
      table(
        '| Token         | Description         | Value        |',
        '| ------------- | ------------------- | ------------ |',
        '| `blurFrosted` | A **frosted** blur. | `blur(32px)` |'
      )
    );
    expect(renderToMarkdown(jsx(TokensTable, { meta: {} }), react)).toBe('\n');
  });

  it('CssVariablesTable lists a record or a list of variables', () => {
    const variable = { property: '--p-blur-frosted', value: 'blur(32px)', description: 'A `frosted` blur.' };
    const expected = table(
      '| CSS variable       | Description       | Value        |',
      '| ------------------ | ----------------- | ------------ |',
      '| `--p-blur-frosted` | A `frosted` blur. | `blur(32px)` |'
    );

    expect(renderToMarkdown(jsx(CssVariablesTable, { variables: [variable] }), react)).toBe(expected);
    expect(renderToMarkdown(jsx(CssVariablesTable, { variables: { frosted: variable } }), react)).toBe(expected);
  });

  it('ColorSchemeClassesTable lists the classes with their usage', () => {
    const classes = [
      { selector: '.scheme-dark', usage: 'class="scheme-dark"', description: 'Forces the dark scheme.' },
    ];

    expect(renderToMarkdown(jsx(ColorSchemeClassesTable, { classes }), react)).toBe(
      table(
        '| CSS class      | Usage                 | Description             |',
        '| -------------- | --------------------- | ----------------------- |',
        '| `.scheme-dark` | `class="scheme-dark"` | Forces the dark scheme. |'
      )
    );
  });

  it('ScssVariablesTable and ScssMixinsTable list the variables and the mixins as they are included', () => {
    const variables = [{ name: '$radius-xs', value: '4px', description: 'The smallest radius.' }];
    const mixins = [
      { name: 'focus-visible', signature: '()', description: 'The focus style.' },
      { name: 'pds-grid', description: 'The grid, see [Grid](/scss/grid/usage).' },
    ];

    expect(renderToMarkdown(jsx(ScssVariablesTable, { variables }), react)).toBe(
      table(
        '| SCSS variable | Description          | Value |',
        '| ------------- | -------------------- | ----- |',
        '| `$radius-xs`  | The smallest radius. | `4px` |'
      )
    );
    expect(renderToMarkdown(jsx(ScssMixinsTable, { mixins }), react)).toBe(
      table(
        '| SCSS mixin                 | Description                             |',
        '| -------------------------- | --------------------------------------- |',
        '| `@include focus-visible()` | The focus style.                        |',
        '| `@include pds-grid`        | The grid, see [Grid](/scss/grid/usage). |'
      )
    );
  });

  it('TailwindVariablesTable lists the variables with the classes they generate', () => {
    const variables = [
      {
        property: '--radius-xs',
        classes: ['rounded-xs', 'rounded-t-xs'],
        value: '4px',
        description: 'The smallest radius.',
      },
      { property: '--blur-frosted', value: 'blur(32px)', description: 'A blur.' },
    ];

    expect(renderToMarkdown(jsx(TailwindVariablesTable, { variables }), react)).toBe(
      table(
        '| Tailwind CSS variable | Tailwind CSS class          | Description          | Value        |',
        '| --------------------- | --------------------------- | -------------------- | ------------ |',
        '| `--radius-xs`         | `rounded-xs` `rounded-t-xs` | The smallest radius. | `4px`        |',
        '| `--blur-frosted`      |                             | A blur.              | `blur(32px)` |'
      )
    );
  });

  it('TailwindUtilitiesTable lists the utilities of a nested branch in the order of its source', () => {
    const utilities = {
      template: { class: 'grid-template', description: 'The grid.' },
      columns: [{ class: 'col-basic', description: 'The basic column.' }],
    };

    expect(renderToMarkdown(jsx(TailwindUtilitiesTable, { utilities }), react)).toBe(
      table(
        '| Tailwind @utility CSS class | Description       |',
        '| --------------------------- | ----------------- |',
        '| `grid-template`             | The grid.         |',
        '| `col-basic`                 | The basic column. |'
      )
    );
  });

  it('StylesTable lists tokens and utilities, with a value column unless all of them are functions', () => {
    const meta = {
      radius: { xs: { name: 'radiusXs', value: '4px', description: 'The smallest radius.' } },
      heading: { name: 'headingStyle', styles: { fontWeight: 400 }, description: 'A heading.' },
      focus: { name: 'getFocusVisibleStyle', styles: () => ({}), description: 'The focus style.' },
    };

    expect(renderToMarkdown(jsx(StylesTable, { meta: meta as never }), react)).toBe(
      table(
        '| JS                     | Description          | Value                |',
        '| ---------------------- | -------------------- | -------------------- |',
        '| `radiusXs`             | The smallest radius. | `4px`                |',
        '| `headingStyle`         | A heading.           | `{"fontWeight":400}` |',
        '| `getFocusVisibleStyle` | The focus style.     |                      |'
      )
    );
    expect(
      renderToMarkdown(jsx(StylesTable, { meta: { focus: meta.focus } as never, columnLabel: 'JS Function' }), react)
    ).toBe(
      table(
        '| JS Function            | Description      |',
        '| ---------------------- | ---------------- |',
        '| `getFocusVisibleStyle` | The focus style. |'
      )
    );
  });
});

describe('StylesheetViewer', () => {
  it('renders nothing, as the page names the import of the file', () => {
    expect(renderToMarkdown(jsx(StylesheetViewer, { file: 'variables.css' }), react)).toBe('\n');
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
    '\n## Alternatives\n\n' +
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

/** An output that writes the code of a pattern as a file of its own, like the Storefront's Markdown. */
const patternFiles = { ...react, exampleFiles: ['pattern'] };

const OVERLAY_LINKS =
  '- Live: [Header: Overlay](/examples/patterns/header/overlay/index.html)\n' +
  '- Source code: [index.html, style.css, main.js](document:pattern/patterns/header/overlay)\n' +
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
    expect(
      renderToMarkdown(jsx(WebsiteViewer, { example: OVERLAY, src: '/v4/x', mediaPath: '/v4/y' }), patternFiles)
    ).toBe(OVERLAY_LINKS);
  });
});

describe('Example', () => {
  it('renders the description of a pattern or template, followed by its links', () => {
    expect(renderToMarkdown(jsx(Example, { example: OVERLAY }), patternFiles)).toBe(
      `A header that overlays the hero.\n\n${OVERLAY_LINKS}`
    );
  });

  const CODE = {
    'vanilla-js': '<p-button>Send</p-button>',
    angular: "@Component({ template: '<p-button>Send</p-button>' })",
    react: '<PButton>Send</PButton>',
    vue: '<template><PButton>Send</PButton></template>',
  };
  const Description = Object.assign(() => jsx('p', { children: 'A button that submits a form.' }), {
    [MDX_CONTENT]: true,
  });

  it.each(['story', 'framework'] as const)('renders the description of a %s example, then its code', (kind) => {
    const example: DocsCodeExample = { id: 'components/button/form', kind, title: 'Form', code: CODE, Description };

    expect(renderToMarkdown(jsx(Example, { example }), react)).toBe(
      'A button that submits a form.\n\n```tsx\n<PButton>Send</PButton>\n```\n'
    );
    expect(renderToMarkdown(jsx(Example, { example }), { framework: 'vanilla-js' })).toBe(
      'A button that submits a form.\n\n```html\n<p-button>Send</p-button>\n```\n'
    );
  });

  it('renders the code alone of an example without a description', () => {
    const example: DocsCodeExample = { id: 'components/button/form', kind: 'story', title: 'Form', code: CODE };

    expect(renderToMarkdown(jsx(Example, { example }), { framework: 'vue' })).toBe(
      '```vue\n<template><PButton>Send</PButton></template>\n```\n'
    );
  });
});

describe('FrameworkTabs', () => {
  it('renders nothing, as a page is written once per framework', () => {
    expect(renderToMarkdown(jsx(FrameworkTabs, { label: 'Select the framework' }), react)).toBe('\n');
  });
});

describe('FrameworkCodeBlock', () => {
  const tree = jsx(FrameworkCodeBlock, {
    language: 'bash',
    render: ({
      componentPackageName,
      getSkillName,
    }: {
      componentPackageName: string;
      getSkillName: (skill: 'knowledge') => string;
    }) => `
      npx pds-skill --package ${componentPackageName} \\
        --skill ${getSkillName('knowledge')}
    `,
  });

  it('renders the code of the framework being written, without the indentation of its template', () => {
    expect(renderToMarkdown(tree, react)).toBe(
      '```bash\nnpx pds-skill --package @porsche-design-system/components-react \\\n  --skill pds-knowledge-react\n```\n'
    );
    expect(renderToMarkdown(tree, { framework: 'vanilla-js' })).toBe(
      '```bash\nnpx pds-skill --package @porsche-design-system/components-js \\\n  --skill pds-knowledge-js\n```\n'
    );
  });
});

describe('normalizeCodeBlock', () => {
  it('normalizes outer blank lines and common indentation', () => {
    expect(
      normalizeCodeBlock(`
        first
          second

        third
      `)
    ).toBe('first\n  second\n\nthird');
  });

  it('normalizes line endings and empty input', () => {
    expect(normalizeCodeBlock('\r\n  first\r\n  second\r\n')).toBe('first\nsecond');
    expect(normalizeCodeBlock(' \n\t')).toBe('');
  });
});

describe('FrameworkName, FrameworkPackage and FrameworkSkill', () => {
  it('render the value of the framework being written as text', () => {
    const tree = jsx('p', {
      children: [
        jsx(FrameworkName, {}),
        ', ',
        jsx(FrameworkName, { format: 'name' }),
        ', ',
        jsx(FrameworkPackage, {}),
        ', ',
        jsx(FrameworkSkill, {}),
        ', ',
        jsx(FrameworkSkill, { skill: 'audit-deprecations' }),
      ],
    });

    expect(renderToMarkdown(tree, react)).toBe(
      'react, React, @porsche-design-system/components-react, pds-knowledge-react, pds-audit-deprecations-react\n'
    );
    expect(renderToMarkdown(tree, { framework: 'vanilla-js' })).toBe(
      'js, Vanilla JS, @porsche-design-system/components-js, pds-knowledge-js, pds-audit-deprecations-js\n'
    );
  });

  it('join the text around them within inline code', () => {
    const tree = jsx('p', { children: ['Invoke ', jsx('code', { children: ['/', jsx(FrameworkSkill, {})] }), '.'] });

    expect(renderToMarkdown(tree, react)).toBe('Invoke `/pds-knowledge-react`.\n');
  });
});

describe('FrameworkLink', () => {
  const href = ({ framework }: { framework: string }) => `/developing/${framework}/getting-started`;

  it('renders the link of the framework being written, on lines of its own', () => {
    const tree = jsx(FrameworkLink, {
      href,
      children: jsx('p', { children: [jsx(FrameworkName, { format: 'name' }), ' Getting Started guide'] }),
    });

    expect(renderToMarkdown(tree, react)).toBe('[React Getting Started guide](/developing/react/getting-started)\n');
    expect(renderToMarkdown(tree, { framework: 'vanilla-js' })).toBe(
      '[Vanilla JS Getting Started guide](/developing/vanilla-js/getting-started)\n'
    );
  });

  it('renders the link within a sentence', () => {
    const tree = jsx('p', { children: ['See the ', jsx(FrameworkLink, { href, children: 'guide' }), '.'] });

    expect(renderToMarkdown(tree, react)).toBe('See the [guide](/developing/react/getting-started).\n');
  });

  it('keeps a sentence together that is not in a paragraph of its own, as in a notification', () => {
    const tree = jsx(Notification, { children: ['See the ', jsx(FrameworkLink, { href, children: 'guide' }), '.'] });

    expect(renderToMarkdown(tree, react)).toBe('> See the [guide](/developing/react/getting-started).\n');
  });
});

describe('ContentCallout', () => {
  it('renders a blockquote under its title in bold', () => {
    const tree = jsx(ContentCallout, {
      title: 'Install with an AI agent',
      icon: 'ai-spark',
      children: [jsx('p', { children: 'Use this prompt:' }), jsx(PromptBox, { children: 'Set up the skills.' })],
    });

    expect(renderToMarkdown(tree, react)).toBe(
      '> **Install with an AI agent**\n>\n> Use this prompt:\n>\n> ```text\n> Set up the skills.\n> ```\n'
    );
  });
});

describe('PromptBox', () => {
  it('renders the prompt as a code block of plain text', () => {
    expect(renderToMarkdown(jsx(PromptBox, { children: 'Set up the skills.\nThen verify them.' }), react)).toBe(
      '```text\nSet up the skills.\nThen verify them.\n```\n'
    );
  });
});

describe('ContentTabs', () => {
  const tabs = jsx(ContentTabs, {
    label: 'Installation method',
    children: [
      jsx(ContentTab, { label: 'Bundled binary', children: jsx('p', { children: 'Run the binary.' }) }),
      jsx(ContentTab, { label: 'Manual symlink', children: jsx('p', { children: 'Create the link.' }) }),
    ],
  });

  it('renders every tab in order, each under its label as a heading below the one of the page', () => {
    const tree = jsx(Fragment, {
      children: [jsx('h2', { children: 'Link the Skill' }), tabs, jsx('h2', { children: 'Verify' })],
    });

    expect(renderToMarkdown(tree, react)).toBe(
      '## Link the Skill\n\n### Bundled binary\n\nRun the binary.\n\n### Manual symlink\n\nCreate the link.\n\n## Verify\n'
    );
  });

  it('renders the labels as headings of the second level without a heading before them', () => {
    expect(renderToMarkdown(tabs, react)).toBe(
      '## Bundled binary\n\nRun the binary.\n\n## Manual symlink\n\nCreate the link.\n'
    );
  });
});

describe('SkillFacts', () => {
  it('renders a table of the aspects and their details, then the note', () => {
    const tree = jsx(SkillFacts, {
      caption: 'Knowledge Skill facts',
      invocation: jsx(Fragment, {
        children: ['Your agent activates ', jsx('code', { children: jsx(FrameworkSkill, {}) }), ' on its own.'],
      }),
      dependencies: jsx(Fragment, {
        children: ['The ', jsx('a', { href: '/skills/knowledge', children: 'Knowledge Skill' }), '.'],
      }),
      reads: 'Its own reference files.',
      writes: 'Nothing of its own.',
      executes: 'Nothing.',
    });

    expect(renderToMarkdown(tree, react)).toBe(
      [
        '| Aspect       | Detail                                                 |',
        '| ------------ | ------------------------------------------------------ |',
        '| Invocation   | Your agent activates `pds-knowledge-react` on its own. |',
        '| Dependencies | The [Knowledge Skill](/skills/knowledge).              |',
        '| Reads        | Its own reference files.                               |',
        '| Writes       | Nothing of its own.                                    |',
        '| Executes     | Nothing.                                               |',
        '',
        SKILL_FACTS_NOTE,
        '',
      ].join('\n')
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

describe('ComponentStatus', () => {
  it('joins the heading with the status of a component that is not stable', () => {
    const heading = (tagName: string) => jsx('h1', { children: ['Name ', jsx(ComponentStatus, { tagName })] });

    expect(renderToMarkdown(heading('p-display'), react)).toBe('# Name (deprecated)\n');
    expect(renderToMarkdown(heading('p-drilldown'), react)).toBe('# Name (experimental)\n');
    expect(renderToMarkdown(heading('p-button'), react)).toBe('# Name\n');
  });
});

describe('ComponentApi', () => {
  const api = {
    propsMeta: {
      variant: {
        description: 'Sets the style. Use `ghost` sparingly.',
        type: 'ButtonVariant',
        defaultValue: 'primary',
        allowedValues: ['primary', 'ghost', 'tertiary'],
        deprecatedValues: ['tertiary'],
      },
      hideLabel: {
        description: 'Hides the label.',
        type: 'boolean',
        defaultValue: false,
        allowedValues: 'boolean',
        isBreakpointCustomizable: true,
      },
      aria: {
        description: '@deprecated Sets ARIA attributes.',
        type: 'ButtonAria',
        defaultValue: null,
        isAria: true,
        isDeprecated: true,
        allowedValues: { 'aria-label': 'string' },
      },
      icon: {
        description: 'Sets the icon.',
        type: 'ButtonIcon',
        defaultValue: 'none',
        allowedValues: ['none', ...ICON_NAMES],
      },
      size: {
        description: 'Sets the size.',
        type: 'ButtonSize',
        defaultValue: 1,
        allowedValues: Array.from({ length: 31 }, (_, index) => index + 1),
      },
      value: {
        description: 'The value. Only [phrasing content](https://developer.mozilla.org/phrasing) and **text**.',
        type: 'string | number | null',
        defaultValue: null,
        allowedValues: ['string', 'number', 'null'],
        isRequired: true,
      },
      values: {
        description: 'The values.',
        type: 'string[] | null',
        defaultValue: null,
        allowedValues: ['array(AllowedTypes.string)', 'null'],
      },
      inputType: {
        description: 'The type.',
        type: 'InputType',
        defaultValue: 'number',
        allowedValues: ['number', 'password'],
      },
      locale: {
        description: 'The locale.',
        type: 'Locale',
        defaultValue: 'l1',
        allowedValues: ['l1', ...Array.from({ length: 31 }, (_, index) => `old${index}`)],
        deprecatedValues: Array.from({ length: 31 }, (_, index) => `old${index}`),
      },
    },
    eventsMeta: {
      update: { description: 'Emitted on change.', type: 'UpdateDetail', typeDetail: '{ value: string }' },
      blur: { description: 'Emitted on blur.', type: 'void' },
    },
    slotsMeta: { '': { description: 'The label.' }, icon: { description: 'An icon.', isDeprecated: true } },
    cssVariablesMeta: { '--p-button-bg': { description: 'The background.', defaultValue: '' } },
  } as never;

  const markdown = renderToMarkdown(
    jsx(Fragment, { children: [jsx('h1', { children: 'Button' }), jsx(ComponentApi, { api })] }),
    react
  );
  const rowsOf = (source: string, name: string) =>
    source
      .split('\n')
      .filter((line) => line.startsWith(`| \`${name}`))
      .map((line) =>
        line
          .split(/(?<!\\)\|/)
          .map((cell) => cell.trim())
          .slice(1, -1)
      );
  const rows = (name: string) => rowsOf(markdown, name);

  it('lists its sections, each under a heading below the one of the page', () => {
    expect(markdown).toContain(
      '**Table of Contents**\n\n- [Properties](#properties)\n- [Events](#events)\n- [Slots](#slots)\n- [CSS Variables](#css-variables)\n\n## Properties\n'
    );
    expect(renderToMarkdown(jsx(ComponentApi, { api, showTableOfContents: false }), react)).toMatch(/^## Properties\n/);
  });

  it('names the type BreakpointCustomizable where a prop is', () => {
    expect(markdown).toContain('```ts\ntype BreakpointCustomizable<T> = {\n  base: T;');
  });

  it('writes a prop with its attribute, description, type and default, sorted by name', () => {
    expect(markdown.indexOf('| `aria`')).toBeLessThan(markdown.indexOf('| `hideLabel`'));
    expect(rows('variant')).toEqual([
      [
        '`variant`',
        '`variant`',
        'Sets the style. Use `ghost` sparingly.',
        "`ButtonVariant`<br>`'primary' \\| 'ghost'`<br>*deprecated:* `'tertiary'`",
        "`'primary'`",
      ],
    ]);
    expect(rows('hideLabel')).toEqual([
      [
        '`hideLabel` *(breakpoint customizable)*',
        '`hide-label`',
        'Hides the label.',
        '`boolean`<br>`BreakpointCustomizable<boolean>`',
        '`false`',
      ],
    ]);
    expect(rows('aria')).toEqual([
      [
        '`aria` *(deprecated)*',
        '`aria`',
        '**deprecated** Sets ARIA attributes.',
        "`type ButtonAria = { 'aria-label'?: string }`",
        '`undefined`',
      ],
    ]);
  });

  it('refers to the icon names for a union that holds them all, and lists another long union below the table', () => {
    expect(rows('icon')[0][3]).toBe(
      `\`ButtonIcon\`<br>\`'none'\` or one of the [${ICON_NAMES.length} icon names](/components/icon/api)`
    );
    expect(rows('size')[0][3]).toBe('`ButtonSize`<br>one of 31 values, listed below the table');
    expect(markdown).toContain('\n\n`ButtonSize`: `1`, `2`, `3`,');
  });

  it('writes a prop whose values are types as its type, and a value that reads like a type as a value', () => {
    expect(rows('value')[0][3]).toBe('`string \\| number \\| null`');
    expect(rows('values')[0][3]).toBe('`string[] \\| null`');
    expect(rows('inputType')[0][3]).toBe("`InputType`<br>`'number' \\| 'password'`");
  });

  it('marks a required prop, and reads the links and bold of a description', () => {
    expect(rows('value')[0][0]).toBe('`value` *(required)*');
    expect(rows('value')[0][2]).toBe(
      'The value. Only [phrasing content](https://developer.mozilla.org/phrasing) and **text**.'
    );
  });

  it('marks a controlled prop and says whether to set it on its event', () => {
    const controlled = renderToMarkdown(
      jsx(ComponentApi, {
        api: {
          propsMeta: {
            open: { description: 'Opens it.', type: 'boolean', defaultValue: false, allowedValues: 'boolean' },
            value: { description: 'The value.', type: 'string', defaultValue: '', allowedValues: 'string' },
            label: { description: 'The label.', type: 'string', defaultValue: '', allowedValues: 'string' },
          },
          controlledMeta: [
            { props: ['open'], event: 'dismiss' },
            { props: ['value'], event: 'change', isInternallyMutated: true },
          ],
        } as never,
        showTableOfContents: false,
      }),
      react
    );

    expect(rowsOf(controlled, 'open')[0].slice(0, 3)).toEqual([
      '`open` *(controlled)*',
      '`open`',
      'Opens it. The component does not change it itself: handle the `dismiss` event and set it yourself.',
    ]);
    expect(rowsOf(controlled, 'value')[0].slice(0, 3)).toEqual([
      '`value` *(controlled)*',
      '`value`',
      'The value. The component also changes it itself and reports that with the `change` event, so you do not have to set it.',
    ]);
    expect(rowsOf(controlled, 'label')[0].slice(0, 3)).toEqual(['`label`', '`label`', 'The label.']);
  });

  it('starts the API of a child component with the components it is only valid in', () => {
    const child = (requiredParent: unknown) =>
      renderToMarkdown(
        jsx(ComponentApi, { api: { requiredParent, slotsMeta: { '': { description: 'The label.' } } } as never }),
        react
      );

    expect(child('p-tabs')).toMatch(/^Only valid inside `p-tabs`\.\n\n\*\*Table of Contents\*\*/);
    expect(child(['p-select', 'p-optgroup'])).toMatch(/^Only valid inside `p-select` or `p-optgroup`\.\n/);
    expect(child(['p-a', 'p-b', 'p-c'])).toMatch(/^Only valid inside `p-a`, `p-b` or `p-c`\.\n/);
    expect(markdown).not.toContain('Only valid inside');
  });

  it('lists a long union of deprecated values below the table as well', () => {
    expect(rows('locale')[0][3]).toBe("`Locale`<br>`'l1'`<br>*deprecated:* 31 values, listed below the table");
    expect(markdown).toContain("\n\n`Locale` (deprecated): `'old0'`, `'old1'`,");
  });

  it('writes events with their type, slots and CSS variables', () => {
    expect(rows('update')).toEqual([
      ['`update`', 'Emitted on change.', '`CustomEvent<UpdateDetail>`<br>`type UpdateDetail = { value: string }`'],
    ]);
    expect(rows('blur')).toEqual([['`blur`', 'Emitted on blur.', '`CustomEvent<void>`']]);
    expect(rows('<slot>')).toEqual([['`<slot>`', 'The label.']]);
    expect(rows('<slot name="icon">')).toEqual([['`<slot name="icon">` *(deprecated)*', 'An icon.']]);
    expect(rows('--p-button-bg')).toEqual([['`--p-button-bg`', 'The background.', '']]);
  });
});

describe('ComponentOverview', () => {
  const markdown = renderToMarkdown(jsx(ComponentOverview, {}), react);

  it('lists every component with its props, events, slots and nested components', () => {
    expect(markdown).toContain(
      '- [`p-banner`](/components/banner/api)\n  - Properties: `open` (controlled), `heading`, `headingTag`, `description`, `position`, `state`, `dismissButton`\n  - Required properties: `open` (controlled)\n  - Events: `dismiss`\n'
    );
  });

  it('marks a controlled prop', () => {
    expect(markdown).toContain(
      '- [`p-accordion`](/components/accordion/api)\n  - Properties: `open` (controlled), `alignMarker`'
    );
  });

  it('names the status of a component and of what it has, and links only a component with a page', () => {
    expect(markdown).toContain('- [`p-display`](/components/display/api) (deprecated)\n');
    expect(markdown).toMatch(/\n- `p-select-option`\n {2}- Properties: /);
    expect(markdown).toMatch(
      /- \[`p-accordion`\]\(\/components\/accordion\/api\)\n {2}- Properties: .*`heading` \(deprecated\)/
    );
  });
});

describe('Configurator', () => {
  const code = {
    'vanilla-js': '<p-button>Some label</p-button>',
    angular: "@Component({ template: '<p-button>Some label</p-button>' })",
    react: '<PButton>Some label</PButton>',
    vue: '<template><PButton>Some label</PButton></template>',
  };

  it('renders the code of the default example, then links the API of its component', () => {
    const example = { id: 'components/button/default', kind: 'story', title: 'Default', code } as const;

    expect(renderToMarkdown(jsx(Configurator, { example }), react)).toBe(
      '```tsx\n<PButton>Some label</PButton>\n```\n\nIts properties, slots, events and CSS variables are listed in its [API](/components/button/api).\n'
    );
    expect(renderToMarkdown(jsx(Configurator, { example }), { framework: 'vanilla-js' })).toMatch(
      /^```html\n<p-button>Some label<\/p-button>\n```\n/
    );
  });

  it('renders the code alone of an example that is not the default of a component', () => {
    const example = { id: 'ag-grid/theme/default', kind: 'framework', title: 'Default', code } as const;

    expect(renderToMarkdown(jsx(Configurator, { example, disableDemo: true }), react)).toBe(
      '```tsx\n<PButton>Some label</PButton>\n```\n'
    );
  });
});

describe('BrowserSupport', () => {
  const support = {
    chrome: '120',
    edge: '120',
    safari: '17.4',
    firefox: '129',
    chromeForAndroid: '120',
    safariForIOS: '17.4',
  };

  it('renders a table with the version each browser needs', () => {
    expect(renderToMarkdown(jsx(BrowserSupport, { support }), react)).toBe(
      [
        '| Browser            | Version |',
        '| ------------------ | ------- |',
        '| Chrome             | >= 120  |',
        '| Edge               | >= 120  |',
        '| Safari             | >= 17.4 |',
        '| Firefox            | >= 129  |',
        '| Chrome for Android | >= 120  |',
        '| Safari for iOS     | >= 17.4 |',
        '',
      ].join('\n')
    );
  });

  it('adds the note of a browser that supports the component only partially', () => {
    const partial = { ...support, firefox: { version: '129', support: 'partial', message: 'Without the animation.' } };

    expect(renderToMarkdown(jsx(BrowserSupport, { support: partial }), react)).toContain(
      '| Firefox            | >= 129  | Without the animation. |'
    );
  });
});

describe('A11yIntegrationExamples', () => {
  const snippets = (label: string) => ({
    'vanilla-js': `<p-button icon="close">${label}</p-button>`,
    angular: `<p-button icon="close">${label}</p-button>`,
    react: `<PButton icon="close">${label}</PButton>`,
    vue: `<PButton icon="close">${label}</PButton>`,
  });
  const examples = [
    {
      id: 'components/button/accessibility/icon-only',
      kind: 'accessibility',
      title: 'Icon-only button without accessible name',
      antiPattern: snippets(''),
      recommended: snippets('Close'),
    },
  ] as const;

  it('renders each example under its title, with both snippets for the framework being written', () => {
    expect(renderToMarkdown(jsx(A11yIntegrationExamples, { examples }), react)).toBe(
      `${[
        '## Integration examples',
        '### Icon-only button without accessible name',
        '❌ Anti-pattern',
        '```tsx\n<PButton icon="close"></PButton>\n```',
        '✅ Recommended',
        '```tsx\n<PButton icon="close">Close</PButton>\n```',
      ].join('\n\n')}\n`
    );
    expect(renderToMarkdown(jsx(A11yIntegrationExamples, { examples }), { framework: 'vue' })).toContain(
      '```html\n<PButton icon="close">Close</PButton>\n```'
    );
  });

  it('renders nothing without examples', () => {
    expect(renderToMarkdown(jsx(A11yIntegrationExamples, { examples: [] }), react)).toBe('\n');
  });
});

describe('MarkdownOnly', () => {
  it('writes its content as it is, headings and components included', () => {
    const tree = jsx(Fragment, {
      children: [
        jsx('h1', { children: 'Introduction' }),
        jsx(MarkdownOnly, {
          children: [
            jsx('h2', { children: 'Framework syntax' }),
            jsx(FrameworkOnly, { frameworks: ['react'], children: jsx('p', { children: 'Write camelCase.' }) }),
          ],
        }),
        jsx('p', { children: 'An overview.' }),
      ],
    });

    expect(renderToMarkdown(tree, react)).toBe(
      '# Introduction\n\n## Framework syntax\n\nWrite camelCase.\n\nAn overview.\n'
    );
    expect(renderToMarkdown(tree, { framework: 'vue' })).toBe(
      '# Introduction\n\n## Framework syntax\n\nAn overview.\n'
    );
  });
});

describe('StorefrontOnly', () => {
  it('leaves out what only the Storefront shows, a sentence or a part of one', () => {
    const tree = jsx(Fragment, {
      children: [
        jsx('p', {
          children: [
            'The tile grows with its content',
            jsx(StorefrontOnly, { children: ' (see first row in example)' }),
            '.',
          ],
        }),
        jsx(StorefrontOnly, { children: jsx('p', { children: 'Try pasting `1234` into the example below.' }) }),
      ],
    });

    expect(renderToMarkdown(tree, react)).toBe('The tile grows with its content.\n');
  });
});
