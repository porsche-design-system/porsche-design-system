import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const packageRoot = path.resolve(import.meta.dirname, '../../..');

/**
 * Renders a fixture the way the Storefront's Markdown build does: in Node, with the hooks, within a small site of fixture
 * pages (see `tests/unit/fixtures/render.ts`).
 */
const renderFixture = async (fixture: string) => {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ['--import', 'tsx', '--import', './src/renderer/register.mjs', 'tests/unit/fixtures/render.ts', fixture],
    { cwd: packageRoot }
  );
  return JSON.parse(stdout);
};

describe('MDX to Markdown', () => {
  it('runs imports, expressions, components and composed MDX', async () => {
    const { kind, metadata, files } = await renderFixture('page');

    expect(kind).toBe('independent');
    expect(metadata).toEqual({ title: 'Fixture' });
    expect(files['page.md']).toMatchSnapshot();
  });

  it('writes one variant per framework when the output depends on it', async () => {
    const { kind, files } = await renderFixture('switchable');

    expect(kind).toBe('switchable');
    expect(files).toEqual({
      'switchable.vanilla-js.md': '# Switchable\n\n## Usage\n',
      'switchable.angular.md': '# Switchable\n\n## Usage\n',
      'switchable.react.md': '# Switchable\n\n> Only for React.\n\n## Usage\n',
      'switchable.vue.md': '# Switchable\n\n## Usage\n',
    });
  });

  it('renders only the framework a page is written for', async () => {
    const { kind, frameworks, files } = await renderFixture('specific');

    expect({ kind, frameworks }).toEqual({ kind: 'specific', frameworks: ['react'] });
    expect(files).toEqual({ 'specific.md': '# Specific\n\n> Only for React.\n' });
  });

  it('writes the document a page brings along once, with the link to it resolved by the output', async () => {
    const { kind, files, documents } = await renderFixture('documents');

    expect(kind).toBe('independent');
    expect(files['documents.md']).toBe(
      [
        '# Documents',
        '',
        '## Overlay',
        '',
        'A header that overlays the hero.',
        '',
        '- Live: [Header: Overlay](/v4/examples/patterns/header/overlay/index.html)',
        '- Source code: [index.html, style.css, main.js](/v4/example-code/patterns/header/overlay.md)',
        '- Components: [`p-button`](/v4/components/button/)',
        '',
      ].join('\n')
    );
    expect(Object.keys(documents)).toEqual(['example-code/patterns/header/overlay.md']);
    expect(documents['example-code/patterns/header/overlay.md']).toMatchSnapshot();
  });

  it('fails for a framework that does not exist', async () => {
    await expect(renderFixture('invalid-framework')).rejects.toThrow(
      '`framework` must be one of vanilla-js, angular, react, vue'
    );
  });

  it('fails the build for a component that is not imported from the package', async () => {
    await expect(renderFixture('unregistered')).rejects.toThrow(
      /unregistered\.mdx:5:1.*<LiveDemo> must be imported from @porsche-design-system\/docs-components\/<topic>\/<Name>, not from \.\/LiveDemo/
    );
  });

  it('fails the build for a component whose Markdown implementation is still to come', async () => {
    await expect(renderFixture('pending')).rejects.toThrow(
      /Component "A11yIntegrationExamples" in MDX \(.*pending\.mdx:5:1\) has no Markdown implementation yet\./
    );
  });
});

describe('links', () => {
  it('point to the Markdown of the same deployment, the HTML page without Markdown, or the file', async () => {
    const { files } = await renderFixture('links');

    expect(files['links.md']).toBe(
      [
        '# Links',
        '',
        '## Usage',
        '',
        '- [Specific](/v4/specific.md)',
        '- [Switchable](/v4/switchable.react.md#usage)',
        '- [Independent](/v4/page.md#setup)',
        '- [Without Markdown](/v4/partials/introduction/)',
        '- [External](https://react.dev)',
        '- [Anchor](#usage)',
        '- [File](/v4/assets/compulsory-statement.txt)',
        '',
        '![Architecture](/v4/assets/architecture.png)',
        '',
      ].join('\n')
    );
  });

  it('fail the build for a route that does not exist', async () => {
    await expect(renderFixture('broken-link')).rejects.toThrow(
      /broken-link\.mdx: broken links: \/does\/not\/exist\/ \(no such route\)/
    );
  });

  it('fail the build for an anchor that is no heading of its target', async () => {
    await expect(renderFixture('broken-anchor')).rejects.toThrow(
      /broken-anchor\.mdx: broken links: \/page\/#installation \(no such heading\), #usage \(no such heading\)/
    );
  });

  it('fail the build for a file the site does not serve', async () => {
    await expect(renderFixture('broken-file')).rejects.toThrow(
      /broken-file\.mdx: broken links: \/assets\/removed\.png \(no such file\)/
    );
  });

  it('fail the build for a relative path', async () => {
    await expect(renderFixture('relative-file')).rejects.toThrow(
      /relative-file\.mdx: broken links: assets\/architecture\.png \(relative/
    );
  });
});
