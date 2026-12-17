import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { createElement } from 'preact';
import { render } from 'preact-render-to-string';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';
import { assertCommentText, commentTag, renderComments, wrapComments } from '../../../lib/comment.ts';
import { getComponents } from '../../../lib/components.ts';
import {
  dedent,
  exampleBanner,
  extractScripts,
  formatScriptEntry,
  getScriptEntry,
  linkStylesForDev,
  scriptEntryTag,
} from '../../../lib/entries.ts';
import { getExampleModule, getExportModule } from '../../../lib/exports.ts';
import { getPackageJson, getViteConfig } from '../../../lib/generateProject.ts';
import { escapeInlineScript, escapeInlineStyle, inlineBundle } from '../../../lib/inline.ts';
import {
  doctype,
  exampleNote,
  findPages,
  normalizeClassAttributes,
  type PageModule,
  pdsVersion,
  renderPage,
  resolvePagePath,
} from '../../../lib/jsx.ts';
import { assertExampleMeta, hasDarkScheme, type PageExample } from '../../../lib/meta.ts';
import {
  categories,
  examplesPath,
  getPageId,
  getPagePath,
  mediaPath,
  resolvePageLocation,
  scriptEntryName,
} from '../../../lib/projects.ts';
import { readVersions, srcDir } from '../../../lib/shared.ts';
import { TemplatePage } from '../../../src/_layouts/TemplatePage.tsx';
import { Comment } from '../../../src/_partials/Comment.tsx';
import LandingPage from '../../../src/templates/landing-page/index.page.tsx';
import { countOccurrences, examplePages } from '../helpers/index.ts';

/**
 * The stylesheet Tailwind compiles for every token of a text, in every shape its extractor could cut the token into –
 * a word that reads like a utility (`static`, `block`, `hidden`, `table`, …) would change it.
 */
const getUtilitiesOf = async (text: string): Promise<string> => {
  const require = createRequire(import.meta.url);
  const compiler = await compile('@import "tailwindcss";', {
    base: import.meta.dirname,
    loadStylesheet: async (id, base) => {
      const file = id.startsWith('.') ? path.resolve(base, id) : require.resolve(`${id}/index.css`);
      return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
    },
  });
  const candidates = text
    .split(/\s+/)
    .flatMap((token) => [token, ...token.split(/[^\w-]+/), ...token.split(/[^\w:/.()-]+/)])
    .filter(Boolean);

  return compiler.build([...new Set(candidates)]);
};

/**
 * The build pipeline: how a URL maps to a page, how a page becomes a project, what that project and its StackBlitz
 * payload contain, how its entry is generated and inlined, and what `renderPage()` emits.
 *
 * None of this is visible to the Playwright suites, which only ever open the finished page: the dev server, the
 * project StackBlitz opens and every way the build is meant to fail are covered here or nowhere.
 */

describe('resolvePagePath()', () => {
  it('should map a nested directory URL to its index page', () => {
    expect(resolvePagePath('/templates/landing-page/')).toBe('templates/landing-page/index.page.tsx');
  });

  it('should map an explicit .html URL to its page', () => {
    expect(resolvePagePath('/patterns/header/overlay/index.html')).toBe('patterns/header/overlay/index.page.tsx');
  });

  it('should ignore query strings and hashes', () => {
    expect(resolvePagePath('/templates/landing-page/?foo=bar#features')).toBe('templates/landing-page/index.page.tsx');
  });

  it('should decode escaped characters', () => {
    expect(resolvePagePath('/landing%20page/')).toBe('landing page/index.page.tsx');
  });

  it.each(['/style.css', '/patterns/header/overlay/main.js', '/@vite/client'])(
    'should return undefined for the asset request "%s"',
    (url) => {
      expect(resolvePagePath(url)).toBeUndefined();
    }
  );
});

describe('projects', () => {
  it('should know the two categories, none of them named like the media folder next to them', () => {
    expect(categories.map(({ category }) => category)).toEqual(['patterns', 'templates']);
    // The storefront serves `public/examples/{patterns,templates,media}/` side by side.
    expect(categories.map(({ category }) => `${examplesPath}${category}/`)).not.toContain(mediaPath);
  });

  it.each([
    ['patterns/footer/index.page.tsx', { category: 'patterns', pageDir: 'footer' }],
    ['patterns/header/overlay/index.page.tsx', { category: 'patterns', pageDir: 'header/overlay' }],
    ['templates/landing-page/index.page.tsx', { category: 'templates', pageDir: 'landing-page' }],
  ])('should locate "%s" as a page of its category', (relativePath, expected) => {
    expect(resolvePageLocation(relativePath)).toEqual(expected);
  });

  // A page at the root of a category would be a project containing every other page of it – the build rejects it.
  it.each(['index.page.tsx', 'patterns/index.page.tsx', 'style.css'])(
    'should not locate "%s" as a page',
    (relativePath) => {
      expect(resolvePageLocation(relativePath)).toBeUndefined();
    }
  );

  it.each([
    [{ category: 'patterns', pageDir: 'footer' }, 'patterns-footer'],
    [{ category: 'patterns', pageDir: 'header/overlay' }, 'patterns-header-overlay'],
  ] as const)('should name the page %o "%s"', (location, expected) => {
    expect(getPageId(location)).toBe(expected);
  });
});

describe('generated project', () => {
  const [patterns] = categories;
  const location = { category: 'patterns', pageDir: 'header/overlay' } as const;
  const versions = {
    '@porsche-design-system/components-js': '1.0.0',
    tailwindcss: '4.0.0',
    '@tailwindcss/vite': '4.0.0',
    '@types/node': '26.0.0',
    lightningcss: '1.0.0',
    vite: '8.0.0',
  };

  it('should name the package after the page', () => {
    expect(JSON.parse(getPackageJson(location, versions)).name).toBe(
      '@porsche-design-system/example-patterns-header-overlay'
    );
  });

  it('should keep the Vite config to what a single page needs, so it builds in StackBlitz as it builds here', () => {
    const config = getViteConfig(patterns);

    // `index.html` next to the config is Vite's default input, and the project root is where the config is.
    expect(config).not.toContain('rollupOptions');
    expect(config).not.toContain('root:');
    expect(config).not.toContain('base:');
    expect(config).not.toContain('publicDir');
    expect(config).not.toContain('import.meta.dirname');
    expect(config).toContain('getLoaderScript()');
  });

  it('should never add the inline plugin to the project StackBlitz opens', () => {
    expect(getViteConfig(patterns)).not.toContain('inlineEntries');
  });

  it('should pin the version of the components the note of every page names', () => {
    const { dependencies } = JSON.parse(getPackageJson(location, readVersions()));

    expect(pdsVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(dependencies['@porsche-design-system/components-js']).toBe(pdsVersion);
    expect(exampleNote).toContain(`@porsche-design-system/components-js ${pdsVersion}.`);
  });
});

describe('media', () => {
  it('should serve the media below the path the storefront serves the examples from', () => {
    expect(mediaPath).toBe('/examples/media/');
    expect(mediaPath.startsWith(examplesPath)).toBe(true);
  });

  it.each(examplePages)('should reference no root-absolute URL in "%s" but its media', async (_name, Page) => {
    const html = await renderPage(Page);
    const rootAbsolute = Array.from(html.matchAll(/\s(?:src|href|poster|srcset)="(\/[^/"][^"]*)"/g), ([, url]) => url);

    for (const url of rootAbsolute) {
      expect(url.startsWith(mediaPath)).toBe(true);
    }
  });
});

describe('inline plugin', () => {
  const asset = (fileName: string, source: string) => ({ type: 'asset' as const, fileName, source });
  const chunk = (fileName: string, code: string) => ({ type: 'chunk' as const, fileName, code });

  /** A bundle as Vite hands it over, with the tags it emits for the script entry and the stylesheet. */
  const getBundle = (html: string, files: ReturnType<typeof asset | typeof chunk>[]) =>
    Object.fromEntries(
      [asset('index.html', html), ...files].map((file) => [file.fileName, file])
    ) as unknown as Parameters<typeof inlineBundle>[0];

  const viteHtml =
    '<html><head><script type="module" crossorigin src="/assets/index-a1.js"></script><link rel="stylesheet" crossorigin href="/assets/index-b2.css"></head><body></body></html>';

  it('should inline the script and the stylesheet and drop the emitted files', () => {
    const bundle = getBundle(viteHtml, [chunk('assets/index-a1.js', 'go();\n'), asset('assets/index-b2.css', 'a{}')]);

    inlineBundle(bundle);

    expect(Object.keys(bundle)).toEqual(['index.html']);
    expect(String((bundle['index.html'] as { source: string }).source)).toBe(
      '<html><head><script type="module">go();</script><style>a{}</style></head><body></body></html>'
    );
  });

  it('should find the tags whatever the order of their attributes', () => {
    const html =
      '<head><script src="./assets/x.js" type="module"></script><link href="./assets/y.css" rel="stylesheet"></head>';
    const bundle = getBundle(html, [chunk('assets/x.js', 'x()'), asset('assets/y.css', 'b{}')]);

    inlineBundle(bundle);

    expect(String((bundle['index.html'] as { source: string }).source)).toBe(
      '<head><script type="module">x()</script><style>b{}</style></head>'
    );
  });

  it('should inline a page without behaviour, whose empty entry Vite drops', () => {
    const bundle = getBundle('<head><link rel="stylesheet" href="/assets/y.css"></head>', [
      asset('assets/y.css', 'b{}'),
    ]);

    inlineBundle(bundle);

    expect(String((bundle['index.html'] as { source: string }).source)).toBe('<head><style>b{}</style></head>');
  });

  it.each([
    ['an imported asset', [chunk('assets/index-a1.js', ''), asset('assets/big.webp', '')]],
    ['a second chunk', [chunk('assets/index-a1.js', ''), chunk('assets/lazy.js', '')]],
    ['a second stylesheet', [chunk('assets/index-a1.js', ''), asset('a.css', ''), asset('b.css', '')]],
  ])('should fail the build on %s instead of inlining it silently', (_name, files) => {
    expect(() => inlineBundle(getBundle(viteHtml, files))).toThrow('a page has to build to one HTML file');
  });

  it('should fail the build when the page does not reference the emitted script', () => {
    expect(() => inlineBundle(getBundle('<head></head>', [chunk('assets/index-a1.js', '')]))).toThrow(
      'expected exactly one <script> referencing "assets/index-a1.js", found 0'
    );
  });

  it('should keep inlined code from ending its element early', () => {
    expect(escapeInlineScript("const s = '</script><!-- x';")).toBe("const s = '\\x3C/script>\\x3C!-- x';");
    expect(escapeInlineStyle('a::after{content:"</style>"}')).toBe('a::after{content:"<\\/style>"}');
  });
});

describe('package export', () => {
  const footer: PageExample = {
    id: 'patterns/footer',
    kind: 'pattern',
    title: 'Footer',
    description: "A footer, 'quoted'.",
    components: ['p-text'],
    files: { 'index.html': '<html lang="en"></html>\n' },
    url: '/examples/patterns/footer/index.html',
  };
  const module = getExportModule({ 'patterns/footer': footer, 'templates/landing-page': { ...footer, id: 'x' } });

  it('should re-export the types of lib/meta.ts, and type every example by its path', () => {
    expect(module).toContain("export type { ExampleColorScheme, ExampleMeta, PageExample } from '../lib/meta.ts';");
    expect(module).toContain("export type PageExampleId =\n  | 'patterns/footer'\n  | 'templates/landing-page';");
    expect(module).toContain('export const pageExamples: { readonly [Id in PageExampleId]: PageExample<Id> } = {');
  });

  it('should export the paths the pages and their media are served at', () => {
    expect(module).toContain(`export const examplesPath = '${examplesPath}';`);
    expect(module).toContain(`export const mediaPath = '${mediaPath}';`);
  });

  it('should carry every example verbatim', () => {
    const start = module.indexOf('> } = ') + '> } = '.length;
    const literal = module.slice(start, module.indexOf('\n};', start) + 2);

    expect(JSON.parse(literal)['patterns/footer']).toEqual(footer);
  });

  it('should write a module of every example that carries it alone, typed by its id', () => {
    const lines = getExampleModule(footer);

    expect(lines.slice(0, 2)).toEqual([
      '// Generated by scripts/build.ts from src/ – do not edit.',
      "import type { PageExample } from '../../../lib/meta.ts';",
    ]);
    expect(lines).toContain('export default example;');
    const source = lines.join('\n');
    const start = source.indexOf("PageExample<'patterns/footer'> = ") + "PageExample<'patterns/footer'> = ".length;
    expect(JSON.parse(source.slice(start, source.indexOf('\n};', start) + 2))).toEqual(footer);
  });
});

describe('meta', () => {
  it('should accept a title and a description, trimmed', () => {
    expect(assertExampleMeta({ title: ' Footer ', description: ' A footer.\n' }, 'patterns/footer')).toEqual({
      title: 'Footer',
      description: 'A footer.',
    });
  });

  it.each([undefined, {}, { title: 'Footer' }, { description: 'A footer.' }, { title: ' ', description: 'A footer.' }])(
    'should fail for the meta %o',
    (meta) => {
      expect(() => assertExampleMeta(meta, 'patterns/footer')).toThrow('"patterns/footer" needs to export `meta`');
    }
  );

  it('should fail for markup, since the meta is plain text wherever it is shown', () => {
    expect(() => assertExampleMeta({ title: 'Footer', description: 'A <b>footer</b>.' }, 'patterns/footer')).toThrow(
      'plain text'
    );
  });

  it('should leave the color schemes out when the page does not declare them, and keep them in a stable order', () => {
    expect(assertExampleMeta({ title: 'Footer', description: 'A footer.' }, 'patterns/footer')).not.toHaveProperty(
      'colorSchemes'
    );
    expect(
      assertExampleMeta({ title: 'Tile', description: 'A tile.', colorSchemes: ['dark', 'light'] }, 'patterns/tile')
    ).toEqual({ title: 'Tile', description: 'A tile.', colorSchemes: ['light', 'dark'] });
  });

  it.each([[[]], [['light', 'light']], [['dim']], ['dark']])('should fail for the color schemes %o', (colorSchemes) => {
    expect(() => assertExampleMeta({ title: 'Tile', description: 'A tile.', colorSchemes }, 'patterns/tile')).toThrow(
      'the color schemes of "patterns/tile"'
    );
  });

  it('should apply the dark scheme only to an example built for it', () => {
    expect(hasDarkScheme({})).toBe(false);
    expect(hasDarkScheme({ colorSchemes: ['light'] })).toBe(false);
    expect(hasDarkScheme({ colorSchemes: ['light', 'dark'] })).toBe(true);
  });

  it('should be exported by every page, with a title of its own', async () => {
    const pages = findPages(srcDir);
    const metas = await Promise.all(
      pages.map(async (location) => {
        const page = getPagePath(location);
        const pageModule = (await import(path.join(srcDir, page, 'index.page.tsx'))) as PageModule;
        return assertExampleMeta(pageModule.meta, page);
      })
    );

    expect(pages.length).toBeGreaterThan(0);
    expect(new Set(metas.map(({ title }) => title)).size).toBe(metas.length);
  });
});

describe('getComponents()', () => {
  it('should name every component once, sorted', () => {
    expect(getComponents('<p-text></p-text><p-button></p-button><p-text></p-text>')).toEqual(['p-button', 'p-text']);
  });

  it('should name a sub-component by the component documenting it', () => {
    expect(
      getComponents(
        '<p-drilldown><p-drilldown-item><p-drilldown-link></p-drilldown-link></p-drilldown-item></p-drilldown>'
      )
    ).toEqual(['p-drilldown']);
    expect(getComponents('<p-table><p-table-row><p-table-cell></p-table-cell></p-table-row></p-table>')).toEqual([
      'p-table',
    ]);
  });

  it('should prefer the parent the page renders when a sub-component has several', () => {
    expect(getComponents('<p-multi-select><p-optgroup></p-optgroup></p-multi-select>')).toEqual(['p-multi-select']);
  });

  it('should ignore elements that are not components', () => {
    expect(getComponents('<p-unknown></p-unknown><p></p>')).toEqual([]);
  });
});

describe('entries', () => {
  const sharedStyles = fs.readFileSync(path.join(import.meta.dirname, '../../../src/style.css'), 'utf8') as string;

  it('should keep the shared stylesheet free of relative paths, because it is copied next to every page', () => {
    // It is written to `src/`, `src/footer/` and `src/header/overlay/` alike, so a path out of the folder would
    // resolve differently in each. Tailwind scans the pages from the root of the project instead of being pointed
    // at them, which is why neither `@source` nor `source(none)` is needed.
    expect(sharedStyles).not.toMatch(/["(]\.{1,2}\//);
    expect(sharedStyles).not.toContain('@source');
    expect(sharedStyles).not.toContain('source(none)');
  });

  it('should import the stylesheet from the generated script, so a page references one file only', () => {
    expect(getScriptEntry([])).toBe("import './style.css';\n");
  });

  it('should write the scripts of a page into its entry in document order, under one banner', () => {
    const entry = getScriptEntry(['// header\nconst navButton = null;', '// page\nconsole.warn("hi");']);

    expect(entry).toBe(
      `import './style.css';\n\n${exampleBanner}\n\n// header\nconst navButton = null;\n\n// page\nconsole.warn("hi");\n`
    );
  });

  it('should hoist the imports of the scripts next to the stylesheet import, each of them once', () => {
    const statement = "import { componentsReady } from '@porsche-design-system/components-js';";
    const entry = getScriptEntry([`${statement}\n\ngo();`, `${statement}\ngoOn();`]);

    expect(entry.startsWith(`import './style.css';\n${statement}\n\n${exampleBanner}\n\ngo();\n\ngoOn();`)).toBe(true);
    expect(countOccurrences(entry, statement)).toBe(1);
  });

  it('should fail when two scripts declare the same name, which one module scope cannot hold', () => {
    expect(() => getScriptEntry(['// video\nconst video = null;', '// page\nconst video = null;'])).toThrow(
      /both declare "video"[\s\S]*\/\/ video[\s\S]*\/\/ page/
    );
  });

  it('should move the inline scripts out of the page and link the entry at the end of the body instead', () => {
    const { html, scripts } = extractScripts(
      [
        '<html>',
        '  <body>',
        '    <nav>',
        '      <script type="module">',
        '        // first',
        '        if (a) {',
        '          go();',
        '        }',
        '      </script>',
        '    </nav>',
        '    <script type="module">',
        '      second();',
        '    </script>',
        '  </body>',
        '</html>',
        '',
      ].join('\n')
    );

    expect(scripts).toEqual(['// first\nif (a) {\n  go();\n}', 'second();']);
    expect(html).toBe(`<html>\n  <body>\n    <nav>\n    </nav>\n    ${scriptEntryTag}\n  </body>\n</html>\n`);
  });

  it('should fail on a page without a body, which has no place for its entry', () => {
    expect(() => extractScripts('<p>no layout</p>')).toThrow('</body>');
  });

  it('should keep blank lines inside a script and drop the ones around it', () => {
    expect(dedent('\n\n    a();\n\n      b();\n  \n')).toBe('a();\n\n  b();');
  });

  it.each(examplePages)('should give back the scripts of "%s" exactly as they are authored', async (_name, Page) => {
    // `renderPage()` indents every script to the depth of its element, which `dedent()` undoes. Compared with the
    // unformatted render, any other change of the formatter – quotes, wrapping, semicolons – would show up here.
    const authored = Array.from(
      render(createElement(Page, {})).matchAll(/<script type="module">([\s\S]*?)<\/script>/g),
      ([, code]) => dedent(code)
    );
    const { html, scripts } = extractScripts(await renderPage(Page));

    expect(scripts).toEqual(authored);
    expect(html).not.toContain('<script type="module">');
    expect(countOccurrences(html, scriptEntryTag)).toBe(1);
  });

  it.each(examplePages)('should fit the scripts of "%s" into one entry', async (_name, Page) => {
    const { scripts } = extractScripts(await renderPage(Page));

    // The very calls `scripts/build.ts` makes: it throws when two scripts of a page declare the same top level name,
    // since they end up in a single module scope – in dev each of them is a module of its own and would not tell. The
    // formatter parses the entry, so a syntax error in a script fails here as well.
    await expect(formatScriptEntry(getScriptEntry(scripts))).resolves.toEqual(expect.any(String));
  });

  it('should format the entry the way the repository formats its own code', async () => {
    expect(await formatScriptEntry('import "./style.css"\nconst a = {b: "c"}\n')).toBe(
      "import './style.css';\nconst a = { b: 'c' };\n"
    );
  });

  it('should fail on a script that is not valid JavaScript', async () => {
    await expect(formatScriptEntry('const = ;')).rejects.toThrow();
  });

  it('should link the shared stylesheet in dev, where no entry imports it', () => {
    expect(linkStylesForDev('<head></head><body></body>')).toBe(
      '<head><link rel="stylesheet" href="/style.css" /></head><body></body>'
    );
  });

  // Regression: Vite's own HTML hook runs before the plugin hooks and warms up every `<script src>` it finds, so a
  // page referencing the generated entry would make the dev server log "Failed to load url /main.js". Only the build
  // links the entry.
  it.each(examplePages)(
    'should leave no reference to the generated entry in the dev markup of "%s"',
    async (_name, Page) => {
      expect(linkStylesForDev(await renderPage(Page))).not.toContain(scriptEntryName);
    }
  );
});

describe('renderPage()', () => {
  it('should trim and collapse class attributes, so an unset class in a template literal leaves no space', () => {
    expect(normalizeClassAttributes('<p class="a  b "></p><i class=" "></i><b class="c"></b>')).toBe(
      '<p class="a b"></p><i></i><b class="c"></b>'
    );
  });

  it('should unescape ampersands in class attributes, since Tailwind scans the markup without decoding it', () => {
    expect(
      normalizeClassAttributes(
        '<p class="[&amp;>*]:mb-0 [&amp;_p]:m-0" title="a &amp; b"></p><i class="[&amp;amp;]"></i>'
      )
    ).toBe('<p class="[&>*]:mb-0 [&_p]:m-0" title="a &amp; b"></p><i class="[&amp;amp;]"></i>');
  });

  it('should render arbitrary variants of the pages with a literal ampersand', async () => {
    for (const [, Page] of examplePages) {
      for (const [, value] of (await renderPage(Page)).matchAll(/\sclass="([^"]*)"/g)) {
        expect(value).not.toContain('&amp;');
      }
    }
  });

  it('should leave the content of scripts alone, since it is code rather than markup', () => {
    const html = '<script type="module">el.innerHTML = \'<b class="a  b">\';</script><p class=" x"></p>';

    expect(normalizeClassAttributes(html)).toBe(
      '<script type="module">el.innerHTML = \'<b class="a  b">\';</script><p class="x"></p>'
    );
  });

  it('should recognize scripts the way the HTML parser does, regardless of case and whitespace in the end tag', () => {
    const html =
      '<SCRIPT>a = \'<b class="a  b">\';</SCRIPT ><script>b = \'<i class=" c">\';</script\n><p class=" x"></p>';

    expect(normalizeClassAttributes(html)).toBe(
      '<SCRIPT>a = \'<b class="a  b">\';</SCRIPT ><script>b = \'<i class=" c">\';</script\n><p class="x"></p>'
    );
  });

  it('should prepend the doctype, followed by the note on what the example is', async () => {
    expect((await renderPage(LandingPage)).startsWith(`${doctype}\n${exampleNote}\n<html lang="en">`)).toBe(true);
  });

  it('should keep the note a valid comment', () => {
    expect(exampleNote).toMatch(/^<!--\n[\s\S]*\n-->$/);
    // `--` is a parse error inside a comment, and `-->` or `--!>` would end it early.
    expect(exampleNote.slice('<!--'.length, -'-->'.length)).not.toContain('--');
  });

  // Tailwind scans the `index.html` of every generated project, and with it the note. Every token of the note, in
  // every shape Tailwind's extractor could cut it into, is compiled here – a word that reads like a utility (`static`,
  // `block`, `hidden`, `table`, …) would change the stylesheet.
  it('should keep the note free of anything Tailwind reads as a utility', async () => {
    expect(await getUtilitiesOf(exampleNote)).toBe(await getUtilitiesOf(''));
  });

  // The same holds for the comments of the `Comment` partial, which reach the `index.html` of the example as well.
  it.each(examplePages)(
    'should keep the comments of %s free of anything Tailwind reads as a utility',
    async (_, Page) => {
      const html = await renderPage(Page);
      const comments = [...html.matchAll(/<!--([\s\S]*?)-->/g)]
        .map(([, text]) => text)
        .filter((text) => text !== exampleNote.slice(4, -3));

      expect(await getUtilitiesOf(comments.join(' '))).toBe(await getUtilitiesOf(''));
    }
  );

  it('should render the Comment partial as an HTML comment', async () => {
    const html = await renderPage(() => (
      <TemplatePage meta={{ title: 'Comment', description: 'Comment check' }}>
        <main id="main">
          <Comment>Why the heading is here.</Comment>
          <h1>Comment</h1>
        </main>
      </TemplatePage>
    ));

    expect(html).toMatch(/\n {6}<!-- Why the heading is here\. -->\n {6}<h1>Comment<\/h1>/);
    expect(html).not.toContain(commentTag);
  });

  it('should reject a comment text that is no valid comment or would change the markup', () => {
    for (const text of ['', ' ', 'a -- b', 'a --> b', '-a', 'a-', 'a <b>', 'a & b']) {
      expect(() => assertCommentText(text), text).toThrow();
    }
    expect(() => assertCommentText('A comment, with punctuation: e.g. 24 pixels – fine.')).not.toThrow();
  });

  it('should turn the elements of the Comment partial into HTML comments', () => {
    expect(renderComments(`<div><${commentTag}> Some text </${commentTag}><p>a</p></div>`)).toBe(
      '<div><!-- Some text --><p>a</p></div>'
    );
  });

  it('should give a reason once per page, where it first applies', () => {
    const tile = `<${commentTag}>Why the tile is built this way.</${commentTag}><li></li>`;
    const other = `<${commentTag}>Another reason.</${commentTag}><p></p>`;

    // A page showing a partial more than once repeats its markup, not the reasons for it – and a later page starts
    // anew, since every page is read on its own.
    expect(renderComments(`<ul>${tile}${tile}${other}${tile}</ul>`)).toBe(
      '<ul><!-- Why the tile is built this way. --><li></li><li></li><!-- Another reason. --><p></p><li></li></ul>'
    );
    expect(renderComments(tile)).toBe('<!-- Why the tile is built this way. --><li></li>');
  });

  it('should render reasons following one another as one comment, leaving out those the page has given', () => {
    const comment = (text: string) => `<${commentTag}>${text}</${commentTag}>`;

    expect(renderComments(`${comment('One.')}${comment('Two.')}\n  ${comment('Three.')}<p></p>`)).toBe(
      '<!-- One.\nTwo.\nThree. --><p></p>'
    );
    // What follows the last of them stays as it is, whitespace included.
    expect(renderComments(`${comment('One.')}${comment('Two.')} <p></p>`)).toBe('<!-- One.\nTwo. --> <p></p>');
    expect(
      renderComments(`${comment('One.')}<p></p>${comment('One.')}${comment('Two.')}${comment('Two.')}<p></p>`)
    ).toBe('<!-- One. --><p></p><!-- Two. --><p></p>');
    expect(renderComments(`${comment('One.')}<p></p>${comment('One.')}${comment('One.')}<p></p>`)).toBe(
      '<!-- One. --><p></p><p></p>'
    );
  });

  it('should list the reasons of a comment holding several, each broken at the line length', () => {
    const long = Array.from({ length: 30 }, (_, index) => `word${index}`).join(' ');
    const lines = wrapComments(`    <!-- Short.\n${long}\nLast. -->\n    <p></p>`).split('\n');

    expect(lines[0]).toBe('    <!--');
    expect(lines[1]).toBe('      - Short.');
    expect(lines[2].startsWith('      - word0 ')).toBe(true);
    expect(lines.slice(3, -3).every((line) => line.startsWith('        word') && line.length <= 120)).toBe(true);
    expect(lines.slice(2, -3).join(' ').replace(/\s+/g, ' ').trim()).toBe(`- ${long}`);
    expect(lines.slice(-3)).toEqual(['      - Last.', '    -->', '    <p></p>']);
  });

  it('should leave a comment alone that it did not render on a line of its own', () => {
    const html = '    <!-- One. --> <p>a</p>\n    <!-- Two. -->\n<!--\n  A note.\n-->';

    expect(wrapComments(html)).toBe(html);
  });

  it('should render the Comment partials before an element as one comment', async () => {
    const html = await renderPage(() => (
      <TemplatePage meta={{ title: 'Comment', description: 'Comment check' }}>
        <main id="main">
          <Comment>Why the heading is here.</Comment>
          <Comment>Why it is the first.</Comment>
          <h1>Comment</h1>
        </main>
      </TemplatePage>
    ));

    expect(html).toContain(
      [
        '      <!--',
        '        - Why the heading is here.',
        '        - Why it is the first.',
        '      -->',
        '      <h1>',
      ].join('\n')
    );
  });

  it('should break a comment exceeding the line length into lines of its own, keeping its indentation', () => {
    const text = Array.from({ length: 30 }, (_, index) => `word${index}`).join(' ');
    const wrapped = wrapComments(`    <!-- ${text} -->\n    <!-- Short. -->`);
    const lines = wrapped.split('\n');

    expect(lines[0]).toBe('    <!--');
    expect(lines.at(-1)).toBe('    <!-- Short. -->');
    expect(lines.at(-2)).toBe('    -->');
    expect(lines.slice(1, -2).every((line) => line.startsWith('      word') && line.length <= 120)).toBe(true);
    expect(lines.slice(1, -2).join(' ').replace(/\s+/g, ' ').trim()).toBe(text);
  });

  it('should format the output instead of emitting a single line', async () => {
    const html = await renderPage(LandingPage);

    expect(html.split('\n').length).toBeGreaterThan(20);
    expect(html).toMatch(/\n {2}<head>\n {4}<meta charset="utf-8" \/>/);
    expect(html.endsWith('\n')).toBe(true);
  });

  it('should escape interpolated values', async () => {
    const html = await renderPage(() => (
      <TemplatePage meta={{ title: '<script>alert("x")</script> & more', description: 'Escaping check' }}>
        <main id="main">
          <h1>Escaping</h1>
        </main>
      </TemplatePage>
    ));

    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script');
    expect(html).toContain('&amp; more');
  });

  it('should not leak framework specific attribute names into the markup', async () => {
    const html = await renderPage(LandingPage);

    expect(html).not.toContain('className');
    expect(html).not.toContain('htmlFor');
    expect(html).toContain('class="');
  });

  // The layouts all funnel through `Head`, and this is what pins that down: a layout rendering its own `<head>`
  // would silently ship an indexable page, which nothing else here would catch.
  it.each(examplePages)('should mark "%s" as noindex', async (_name, Page) => {
    expect(await renderPage(Page)).toContain('<meta name="robots" content="noindex"');
  });
});
