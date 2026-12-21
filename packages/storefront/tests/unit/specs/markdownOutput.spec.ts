import fs from 'node:fs';
import path from 'node:path';
import { matchesRoute } from '@porsche-design-system/docs-components/markdown';
import { describe, expect, it } from 'vitest';
import { markdownOutput } from '@/outputs/markdown';
import { getSitemapSources } from '@/outputs/sitemapSources';
import { localPorscheDesignSystemVersion } from '@/utils/porscheDesignSystemVersion';

/**
 * The Markdown `build:markdown` wrote into the export, which `test:unit` builds first: a file for every page and tab
 * of the sitemap, the indexes of their pages, the code of the patterns and templates they show and `llms.txt`. Each file
 * is snapshotted as is, so a change to a page or a Markdown implementation shows in the diff as agents read it.
 */

const distDir = path.resolve(import.meta.dirname, '../../../dist');

const markdownFiles = fs
  .readdirSync(distDir, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.md') || file === 'llms.txt')
  .map((file) => file.split(path.sep).join('/'))
  .sort();

/** The pages of the sitemap by what the definition of the output says of them; the base URL plays no part in that. */
const { exclude, linked, extra } = markdownOutput('');
const sitemapPages = getSitemapSources().pages;
const isLinked = (route: string): boolean => route in linked;
const isExcluded = (route: string): boolean => exclude.some((pattern) => matchesRoute(pattern, route));
const markdownPages = [...sitemapPages, ...extra].filter(({ route }) => !isLinked(route) && !isExcluded(route));

const read = (file: string): string => fs.readFileSync(path.join(distDir, file), 'utf8');

/**
 * Fetch tools pass Markdown under 100,000 characters on as it is and truncate it above; between 50,000 and 100,000
 * some route it through a summarizing model first (https://agentdocsspec.com/spec/web/page-size/). A file may exceed
 * 50,000 characters only when it is listed here with its reason.
 */
const SIZE_LIMIT = 100_000;
const SIZE_BUDGET = 50_000;
const LARGE_FILES: Record<string, string> = {
  'llms.txt':
    'The index links every tab of every page: an agent that may only open an address it was given reaches each page from it. Split, it would have to be read in parts to find a page.',
  'news/migration-guide/porsche-design-system.md':
    'The migration from v3 to v4 is one task, which an agent reads end to end; split, it would read only a part of it.',
  'examples/templates/personalized-mailing/no-video.md':
    'The markup of a template is one document, which an agent rebuilds as a whole; its script and stylesheet are 10,000 characters of it.',
  'examples/templates/personalized-mailing/video.md':
    'The markup of a template is one document, which an agent rebuilds as a whole; its script and stylesheet are 11,000 characters of it.',
};

/** The version changes with every release, so the snapshots hold a placeholder; a test checks the version itself. */
const VERSION_IN_FRONTMATTER = /^(---\n(?:.*\n)*?)version: .*\n/;

/** The code of an example names the package it is built on, with its version, in the comment at its top. */
const EXAMPLE_PACKAGE = `@porsche-design-system/components-js ${localPorscheDesignSystemVersion}`;

/** The example report of the Audit Deprecations Skill names the version it audited, and the one of its sources. */
const AUDITED_VERSION = `**PDS version audited:** \`${localPorscheDesignSystemVersion}\``;
const AUDIT_SOURCE_VERSION = `(PDS ${localPorscheDesignSystemVersion})`;

const withVersionPlaceholder = (content: string): string =>
  content
    .replace(VERSION_IN_FRONTMATTER, '$1version: <version>\n')
    .replaceAll(EXAMPLE_PACKAGE, '@porsche-design-system/components-js <version>')
    .replaceAll(AUDITED_VERSION, '**PDS version audited:** `<version>`')
    .replaceAll(AUDIT_SOURCE_VERSION, '(PDS <version>)');

describe('Storefront Markdown', () => {
  it('resolves to the files its definition describes', async () => {
    const description = fs.readFileSync(
      path.resolve(import.meta.dirname, '../../../generated/outputs/markdown.txt'),
      'utf8'
    );

    // Every file but `llms.txt`, the index, which is no file of a page.
    expect(description).toContain(` ${markdownFiles.length - 1} files.`);
    await expect(description).toMatchFileSnapshot('__snapshots__/outputs/markdown.txt');
  });

  it('has a file for every page and tab of the sitemap, but for those its definition leaves out or links elsewhere', () => {
    const written = (route: string): boolean => markdownFiles.includes(`${route}.md`);
    const leftOut = sitemapPages.map(({ route }) => route).filter((route) => isLinked(route) || isExcluded(route));

    expect(markdownPages.length).toBeGreaterThan(0);
    expect(markdownPages.map(({ route }) => route).filter((route) => !written(route))).toEqual([]);
    expect(leftOut.length).toBeGreaterThan(0);
    expect(leftOut.filter(written)).toEqual([]);
  });

  it('is linked from the HTML of every page with Markdown', () => {
    const unlinked = markdownPages.filter(({ route }) => {
      const html = fs.readFileSync(path.join(distDir, route, 'index.html'), 'utf8');
      return (
        !new RegExp(`<link rel="alternate" type="text/markdown" href="[^"]*/${route}\\.md"`).test(html) ||
        !/<link rel="describedby" href="[^"]*\/llms\.txt"/.test(html)
      );
    });

    expect(unlinked.map(({ route }) => route)).toEqual([]);
  });

  it('links every variant from the HTML of a page that differs per framework', () => {
    const switchable = markdownPages.filter(({ route }) => markdownFiles.includes(`${route}.react.md`));
    const incomplete = switchable.filter(({ route }) => {
      const html = fs.readFileSync(path.join(distDir, route, 'index.html'), 'utf8');
      const alternates = html.match(/<link rel="alternate" type="text\/markdown" href="[^"]*"/g) ?? [];
      return (
        alternates.length !== 5 ||
        ['', '.vanilla-js', '.angular', '.react', '.vue'].some(
          (variant) => !alternates.some((alternate) => alternate.endsWith(`/${route}${variant}.md"`))
        )
      );
    });

    expect(switchable.length).toBeGreaterThan(0);
    expect(incomplete.map(({ route }) => route)).toEqual([]);
  });

  it('links llms.txt once from the HTML of every page, with or without Markdown', () => {
    const routes = [
      '',
      'news/changelog',
      'components',
      'components/button',
      ...markdownPages.map(({ route }) => route),
    ];
    const wrong = routes.filter((route) => {
      const html = fs.readFileSync(path.join(distDir, route, 'index.html'), 'utf8');
      return (html.match(/<link rel="describedby" href="[^"]*\/llms\.txt"/g) ?? []).length !== 1;
    });

    expect(wrong).toEqual([]);
  });

  it('has no snapshot of a file that is no longer written', () => {
    const snapshotDir = path.resolve(import.meta.dirname, '__snapshots__/markdown');
    const written = new Set(markdownFiles.map((file) => `${file}.snap`));
    const orphans = fs
      .readdirSync(snapshotDir, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.snap'))
      .map((file) => file.split(path.sep).join('/'))
      .filter((file) => !written.has(file));

    // A page that is removed, renamed or stops differing per framework leaves its snapshots behind: delete them. A file
    // without a snapshot fails its own test below.
    expect(orphans).toEqual([]);
  });

  it('starts every file but llms.txt with frontmatter for the current version', () => {
    const expected = `version: ${localPorscheDesignSystemVersion}\n`;
    const without = markdownFiles.filter(
      (file) => file !== 'llms.txt' && !read(file).match(VERSION_IN_FRONTMATTER)?.[0].endsWith(expected)
    );

    expect(without).toEqual([]);
  });

  it('writes the code of every pattern and template a page links, and no other', () => {
    const codeFiles = markdownFiles.filter((file) => file.startsWith('examples/'));
    const linked = new Set(
      markdownFiles
        // Not `llms.txt`, which links every document a page brings along: a page has to link it.
        .filter((file) => !file.startsWith('examples/') && file !== 'llms.txt')
        .flatMap((file) =>
          Array.from(read(file).matchAll(/\]\([^)\s]*\/(examples\/[^)\s]+\.md)\)/g), ([, code]) => code)
        )
    );

    expect(codeFiles.length).toBeGreaterThan(0);
    expect(codeFiles).toEqual([...linked].sort());
  });

  it('keeps every file within the size budget', () => {
    const sizes = Object.fromEntries(markdownFiles.map((file) => [file, read(file).length]));
    const over = markdownFiles.filter(
      (file) => sizes[file] > SIZE_LIMIT || (sizes[file] > SIZE_BUDGET && !(file in LARGE_FILES))
    );
    const stale = Object.keys(LARGE_FILES).filter((file) => !(sizes[file] > SIZE_BUDGET));

    expect(over.map((file) => `${file}: ${sizes[file]} characters`)).toEqual([]);
    expect(stale).toEqual([]);
  });

  // `.snap`, so no formatter rewrites the Markdown as written.
  it.each(markdownFiles)('writes %s', async (file) => {
    await expect(withVersionPlaceholder(read(file))).toMatchFileSnapshot(`__snapshots__/markdown/${file}.snap`);
  });
});
