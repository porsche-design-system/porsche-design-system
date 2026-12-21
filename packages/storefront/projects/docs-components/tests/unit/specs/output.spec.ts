import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { matchesRoute } from '../../../src/renderer';

const packageRoot = path.resolve(import.meta.dirname, '../../..');

/** Resolves the output of a definition of `tests/unit/fixtures/output.ts`, in Node, with the hooks. */
const resolveFixture = async (
  definition: string
): Promise<{
  description: string;
  files: Record<string, string>;
  landing?: string;
  index: { category: string; entries: string[] }[];
  introduction?: string;
}> => {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ['--import', 'tsx', '--import', './src/renderer/register.mjs', 'tests/unit/fixtures/output.ts', definition],
    { cwd: packageRoot }
  );
  return JSON.parse(stdout);
};

describe('matchesRoute', () => {
  it('matches a route as it is written', () => {
    expect(matchesRoute('tailwindcss/focus/examples', 'tailwindcss/focus/examples')).toBe(true);
    expect(matchesRoute('tailwindcss/focus/examples', 'tailwindcss/focus/examples/more')).toBe(false);
    expect(matchesRoute('tailwindcss/focus', 'tailwindcss/focus/examples')).toBe(false);
    expect(matchesRoute('a.b', 'axb')).toBe(false);
    expect(matchesRoute('*', '')).toBe(false);
  });

  it('matches one segment for `*` and either of the alternatives in braces', () => {
    const pattern = '{scss,emotion}/*/examples';

    expect(matchesRoute(pattern, 'scss/border/examples')).toBe(true);
    expect(matchesRoute(pattern, 'emotion/media-query/examples')).toBe(true);
    expect(matchesRoute(pattern, 'tailwindcss/border/examples')).toBe(false);
    expect(matchesRoute(pattern, 'scss/border/more/examples')).toBe(false);
    expect(matchesRoute(pattern, 'scss/examples')).toBe(false);
  });

  it('leaves the routes that match an exception', () => {
    const pattern = { match: '{scss,emotion}/*/examples', except: ['*/grid/examples'] };

    expect(matchesRoute(pattern, 'scss/border/examples')).toBe(true);
    expect(matchesRoute(pattern, 'scss/grid/examples')).toBe(false);
  });
});

describe('resolveOutput', () => {
  it('writes the pages of the site for every framework of the output, but those its definition leaves out', async () => {
    const { description } = await resolveFixture('web');

    expect(description).toBe(
      [
        '# Output "web"',
        '',
        'Written for vanilla-js, angular, react, vue. 16 files.',
        '',
        '## Pages: route → file (7)',
        '',
        'page → page.md',
        'guide/usage → guide/usage.md, per framework guide/usage.{vanilla-js,angular,react,vue}.md',
        'styles/examples → styles/examples.md',
        'specific → specific.md (react)',
        'patterns → patterns.md',
        'redirects → redirects.md, per framework redirects.{vanilla-js,angular,react,vue}.md',
        'license → license.md',
        '',
        '## Examples as files: kind and id → file, with the page that shows it (1)',
        '',
        'pattern patterns/header/overlay → code/patterns/header/overlay.md (patterns)',
        '',
        '## Published elsewhere: route → URL (1)',
        '',
        'changelog → https://example.com/CHANGELOG.md',
        '',
        '## Left out (1)',
        '',
        'guide/examples',
        '',
      ].join('\n')
    );
  });

  it('links a file of the output in the framework of the file that links it, and a page without a file on the site', async () => {
    const { files, landing } = await resolveFixture('web');

    // `guide` redirects to its first tab, which the output leaves out, so it leads to the first tab that is written.
    expect(landing).toBe('guide/usage');
    expect(files['redirects.md']).toBe('variants');
    expect(files['redirects.vue.md']).toBe(
      [
        '# Redirects',
        '',
        '- [Guide](/v4/guide/usage.vue.md)',
        '- [Guide: Usage](/v4/guide/usage.vue.md#usage)',
        '- [Changelog](/v4/changelog/)',
        '- [Specific](/v4/specific.md)',
        '',
      ].join('\n')
    );
    expect(files['patterns.md']).toContain('[index.html, style.css, main.js](/v4/code/patterns/header/overlay.md)');
    expect(files['code/patterns/header/overlay.md']).toContain('## index.html');
  });

  it('writes one file per page in an output for one framework, without the pages written for another', async () => {
    const { description, files } = await resolveFixture('skill');

    expect(description).toBe(
      [
        '# Output "skill"',
        '',
        'Written for vue. 7 files.',
        '',
        '## Pages: route → file (6)',
        '',
        'guide/examples → references/guide/examples.md',
        'guide/usage → references/guide/usage.md',
        'styles/examples → references/styles/examples.md',
        'patterns → references/patterns.md',
        'redirects → references/redirects.md',
        'guide/more/links → references/guide/more/links.md',
        '',
        '## Examples as files: kind and id → file, with the page that shows it (1)',
        '',
        'pattern patterns/header/overlay → references/code/patterns/header/overlay.md (patterns)',
        '',
        '## Left out (2)',
        '',
        'page',
        'changelog',
        '',
        '## Written for another framework (1)',
        '',
        'specific',
        '',
      ].join('\n')
    );
    expect(files['references/guide/usage.md']).toBe('# Switchable\n\n## Usage\n');
    expect(files['references/redirects.md']).toBe(
      [
        '# Redirects',
        '',
        '- [Guide](guide/examples.md)',
        '- [Guide: Usage](guide/usage.md#usage)',
        '- [Changelog](https://example.com/changelog/)',
        '- [Specific](https://example.com/specific/)',
        '',
      ].join('\n')
    );
  });

  it('passes the file that holds a link, so the files of an output can link each other relatively', async () => {
    const { files } = await resolveFixture('skill');

    expect(files['references/patterns.md']).toContain(
      '[index.html, style.css, main.js](code/patterns/header/overlay.md)'
    );
    expect(files['references/guide/more/links.md']).toBe(
      [
        '# Redirects',
        '',
        '- [Guide](../examples.md)',
        '- [Guide: Usage](../usage.md#usage)',
        '- [Changelog](https://example.com/changelog/)',
        '- [Specific](https://example.com/specific/)',
        '',
      ].join('\n')
    );
  });

  it('lists its pages for an index by category and sitemap page, a page published elsewhere in its place', async () => {
    const { index, introduction } = await resolveFixture('web');

    expect(index).toEqual([
      {
        category: 'Fixtures',
        entries: [
          'page: page',
          // Its first tab is left out, so its entry starts with the first that is written.
          'guide: guide/usage',
          'styles: styles/examples',
          'specific: specific',
          'patterns: patterns',
          'redirects: redirects',
          'changelog → https://example.com/CHANGELOG.md',
        ],
      },
      { category: 'Optional', entries: ['license: license'] },
    ]);
    expect(introduction).toBeUndefined();
  });

  it('renders the introduction of its index with its links, from where the index is written', async () => {
    const { introduction, files, index } = await resolveFixture('skill');

    expect(introduction).toBe(
      [
        '# Instructions',
        '',
        'Read the [guide](references/guide/examples.md) and its [usage](references/guide/usage.md#usage), then the [setup](#setup).',
        '',
        'Written for Vue.',
        '',
        '## Setup',
        '',
        'The [changelog](https://example.com/changelog/) is published elsewhere.',
        '',
      ].join('\n')
    );
    // It is no page of the output: no file, and no entry of the index.
    expect(Object.keys(files)).not.toContain('SKILL.md');
    expect(index.flatMap(({ entries }) => entries).join()).not.toContain('SKILL.md');
  });

  it('fails for an introduction that is not one file', async () => {
    await expect(resolveFixture('introduction-differs')).rejects.toThrow(
      /Output "web": .*instructions\.mdx differs per framework, but the introduction of an index is one file\./
    );
    await expect(resolveFixture('introduction-with-example')).rejects.toThrow(
      /Output "web": .*documents\.mdx shows an example that is a file of its own, but the introduction of an index is one file\./
    );
  });

  it('fails for a rule of the definition that applies to no page', async () => {
    await expect(resolveFixture('unmatched-exclude')).rejects.toThrow(
      'Output "web": `exclude` excepts "guide/api" from "guide/*", which matches none of its pages; ' +
        '`exclude` names "removed", which matches no page.'
    );
    await expect(resolveFixture('unknown-linked')).rejects.toThrow(
      'Output "web": `linked` names "news/changelog", which is no page.'
    );
  });

  it('fails for an exception that exempts none of the pages its rule matches, and for a rule left without a page', async () => {
    await expect(resolveFixture('idle-exception')).rejects.toThrow(
      'Output "web": `exclude` excepts "styles/examples" from "guide/*", which matches none of its pages; ' +
        '`exclude` names "guide/usage", whose exceptions leave it no page.'
    );
  });

  it('fails for a page without a source', async () => {
    await expect(resolveFixture('missing-source')).rejects.toThrow(
      /Output "web": \/imprint has no .*imprint\.mdx to write\./
    );
  });

  it('fails for two files at one path, the index included', async () => {
    await expect(resolveFixture('duplicate-path')).rejects.toThrow(
      'Output "web": writes guide.md, redirects.md more than once.'
    );
    await expect(resolveFixture('index-at-page')).rejects.toThrow('Output "web": writes page.md more than once.');
  });

  it('fails for an example whose code is a file of its own in an output that names no file for its kind', async () => {
    await expect(resolveFixture('no-example-file')).rejects.toThrow(
      'the code of a pattern is a file of its own, but the output names no file for the examples of this kind'
    );
  });
});
