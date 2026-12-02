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
      'switchable.vanilla-js.md': '# Switchable\n',
      'switchable.angular.md': '# Switchable\n',
      'switchable.react.md': '# Switchable\n\n> Only for React.\n',
      'switchable.vue.md': '# Switchable\n',
    });
  });

  it('renders only the framework a page is written for', async () => {
    const { kind, frameworks, files } = await renderFixture('specific');

    expect({ kind, frameworks }).toEqual({ kind: 'specific', frameworks: ['react'] });
    expect(files).toEqual({ 'specific.md': '# Specific\n\n> Only for React.\n' });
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
      /Component "ComponentStatus" in MDX \(.*pending\.mdx:5:1\) has no Markdown implementation yet\./
    );
  });
});

describe('links', () => {
  it('point to the Markdown of the same deployment, or to the HTML page without Markdown', async () => {
    const { files } = await renderFixture('links');

    expect(files['links.md']).toBe(
      [
        '# Links',
        '',
        '- [Specific](/v4/specific.md)',
        '- [Switchable](/v4/switchable.react.md#usage)',
        '- [Independent](/v4/page.md)',
        '- [Without Markdown](/v4/partials/introduction/)',
        '- [Dynamic](/v4/components/button/)',
        '- [External](https://react.dev)',
        '- [Anchor](#links)',
        '',
      ].join('\n')
    );
  });

  it('fail the build for a route that does not exist', async () => {
    await expect(renderFixture('broken-link')).rejects.toThrow(
      /broken-link\.mdx: links to routes that do not exist: \/does\/not\/exist\//
    );
  });
});
