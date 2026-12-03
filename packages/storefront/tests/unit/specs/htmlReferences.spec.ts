import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { findBrokenReferences } from '@/utils/htmlReferences';

let outDir: string;

/** An export with one image, a page and the given HTML files, each a `<head>` and a `<body>`. */
const createExport = (pages: Record<string, { head?: string; body?: string }>, base = '/pr-4777/'): string => {
  outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'html-references-'));
  const write = (file: string, content: string): void => {
    fs.mkdirSync(path.dirname(path.join(outDir, file)), { recursive: true });
    fs.writeFileSync(path.join(outDir, file), content);
  };
  write('assets/x.png', '');
  write('components/introduction/index.html', `<html><head><base href="${base}"/></head><body></body></html>`);
  for (const [file, { head = '', body = '' }] of Object.entries(pages)) {
    write(file, `<html><head>${head}<base href="${base}"/></head><body>${body}</body></html>`);
  }
  return outDir;
};

afterEach(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

describe('findBrokenReferences', () => {
  it('accepts references below the base path, resolved against <base> after it', () => {
    const body = [
      '<img src="/pr-4777/assets/x.png"/>',
      '<img src="assets/x.png"/>',
      '<a href="/pr-4777/components/introduction/">Components</a>',
      '<a href="components/introduction/">Components</a>',
      '<meta property="og:image" content="https://designsystem.porsche.com/pr-4777/assets/x.png"/>',
      '<img srcset="/pr-4777/assets/x.png 1x, assets/x.png 2x"/>',
      '<a href="https://react.dev">React</a><a href="#main">Skip</a><a href="mailto:a@b.c">Mail</a>',
      '<a href="/">The latest release</a>',
      '<a href="https://designsystem.porsche.com/v3/must-know/performance/cdn">CDN in v3</a>',
    ].join('');

    expect(findBrokenReferences(createExport({ 'index.html': { body } }), 'pr-4777')).toEqual([]);
  });

  it('fails for a path from the root without the base path', () => {
    const broken = findBrokenReferences(
      createExport({ 'index.html': { body: '<img src="/assets/x.png"/>' } }),
      'pr-4777'
    );

    expect(broken).toEqual([
      { reference: '/assets/x.png', file: 'index.html', reason: 'resolves to /assets/x.png, outside /pr-4777/' },
    ]);
  });

  it('resolves a relative reference before <base> against the page, as a browser does', () => {
    const head = '<link rel="preload" as="image" href="assets/x.png"/>';
    const broken = findBrokenReferences(createExport({ 'components/button/index.html': { head } }), 'pr-4777');

    expect(broken).toEqual([
      {
        reference: 'assets/x.png',
        file: 'components/button/index.html',
        reason: 'resolves to /pr-4777/components/button/assets/x.png, which the export lacks',
      },
    ]);
  });

  it('fails for a file or page the export lacks, also as an absolute URL into this deployment', () => {
    const body =
      '<img src="/pr-4777/assets/missing.png"/><a href="/pr-4777/components/missing/">Missing</a>' +
      '<meta property="og:image" content="https://designsystem.porsche.com/pr-4777/assets/og.png"/>';

    expect(
      findBrokenReferences(createExport({ 'index.html': { body } }), 'pr-4777').map(({ reason }) => reason)
    ).toEqual([
      'resolves to /pr-4777/assets/missing.png, which the export lacks',
      'resolves to /pr-4777/components/missing/, which the export lacks',
      'resolves to /pr-4777/assets/og.png, which the export lacks',
    ]);
  });

  it('accepts paths from the root in a build without a base path', () => {
    const body = '<img src="/assets/x.png"/><a href="/components/introduction/">Components</a>';

    expect(findBrokenReferences(createExport({ 'index.html': { body } }, '/'), '')).toEqual([]);
  });
});
