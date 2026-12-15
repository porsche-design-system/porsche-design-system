import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { findBrokenReferences } from './htmlReferences';

let outDir: string;

/** An export with one image, a page and the given HTML files, each a `<head>` and a `<body>`. */
const createExport = (pages: Record<string, { head?: string; body?: string }>, base?: string): string => {
  outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'html-references-'));
  const write = (file: string, content: string): void => {
    fs.mkdirSync(path.dirname(path.join(outDir, file)), { recursive: true });
    fs.writeFileSync(path.join(outDir, file), content);
  };
  const baseTag = base ? `<base href="${base}"/>` : '';
  write('assets/x.png', '');
  write('components/introduction/index.html', `<html><head>${baseTag}</head><body></body></html>`);
  for (const [file, { head = '', body = '' }] of Object.entries(pages)) {
    write(file, `<html><head>${head}${baseTag}</head><body>${body}</body></html>`);
  }
  return outDir;
};

afterEach(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

describe('findBrokenReferences', () => {
  it('accepts references below the base path', () => {
    const body = [
      '<img src="/pr-4777/assets/x.png"/>',
      '<a href="/pr-4777/components/introduction/">Components</a>',
      '<meta property="og:image" content="https://designsystem.porsche.com/pr-4777/assets/x.png"/>',
      '<img srcset="/pr-4777/assets/x.png 1x, /pr-4777/assets/x.png 2x"/>',
      '<a href="https://react.dev">React</a><a href="#main">Skip</a><a href="mailto:a@b.c">Mail</a>',
      '<a href="/">The latest release</a>',
      '<a href="https://designsystem.porsche.com/v3/must-know/performance/cdn">CDN in v3</a>',
    ].join('');

    expect(findBrokenReferences(createExport({ 'index.html': { body } }), 'pr-4777')).toEqual([]);
  });

  it('fails for a relative reference on a nested page without <base>', () => {
    const broken = findBrokenReferences(
      createExport({ 'components/button/index.html': { body: '<img src="assets/x.png"/>' } }),
      'pr-4777'
    );

    expect(broken).toEqual([
      {
        reference: 'assets/x.png',
        file: 'components/button/index.html',
        reason: 'resolves to /pr-4777/components/button/assets/x.png, which the export lacks',
      },
    ]);
  });

  it('fails for a path from the root without the base path, including meta image URLs', () => {
    const broken = findBrokenReferences(
      createExport({
        'index.html': {
          head: '<meta property="og:image" content="https://designsystem.porsche.com/assets/og.png"/>',
          body: '<img src="/assets/x.png"/>',
        },
      }),
      'pr-4777'
    );

    expect(broken).toEqual([
      {
        reference: 'https://designsystem.porsche.com/assets/og.png',
        file: 'index.html',
        reason: 'resolves to /assets/og.png, outside /pr-4777/',
      },
      {
        reference: '/assets/x.png',
        file: 'index.html',
        reason: 'resolves to /assets/x.png, outside /pr-4777/',
      },
    ]);
  });

  it('resolves a relative reference before <base> against the page and after <base> against <base>', () => {
    const head = '<link rel="preload" as="image" href="assets/x.png"/>';
    const body = '<img src="assets/x.png"/>';
    const broken = findBrokenReferences(
      createExport({ 'components/button/index.html': { head, body } }, '/pr-4777/'),
      'pr-4777'
    );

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

  it('accepts paths from the root in a build without a base path, and checks meta image URLs', () => {
    const ok =
      '<img src="/assets/x.png"/><a href="/components/introduction/">Components</a>' +
      '<meta property="og:image" content="https://designsystem.porsche.com/assets/x.png"/>';
    expect(findBrokenReferences(createExport({ 'index.html': { body: ok } }), '')).toEqual([]);

    const missingMeta = '<meta property="og:image" content="https://designsystem.porsche.com/assets/missing.png"/>';
    expect(findBrokenReferences(createExport({ 'index.html': { head: missingMeta } }), '')).toEqual([
      {
        reference: 'https://designsystem.porsche.com/assets/missing.png',
        file: 'index.html',
        reason: 'resolves to /assets/missing.png, which the export lacks',
      },
    ]);
  });

  it('checks the candidates of srcSet and imageSrcSet, as React writes them', () => {
    const head =
      '<link rel="preload" as="image" imageSrcSet="/pr-4777/assets/x.png 1x, /pr-4777/assets/preload@2x.png 2x"/>';
    const body = '<img src="/pr-4777/assets/x.png" srcSet="/pr-4777/assets/x.png 1x, /assets/x@2x.png 2x"/>';

    expect(
      findBrokenReferences(createExport({ 'index.html': { head, body } }), 'pr-4777').map(({ reason }) => reason)
    ).toEqual([
      'resolves to /pr-4777/assets/preload@2x.png, which the export lacks',
      'resolves to /assets/x@2x.png, outside /pr-4777/',
    ]);
  });

  it('checks an absolute URL to the origin, unless it leads to its root or to another deployment', () => {
    const leaving = [
      '<a href="https://designsystem.porsche.com">The latest release</a>',
      '<a href="https://designsystem.porsche.com/">The latest release</a>',
      '<a href="https://designsystem.porsche.com/v3/must-know/performance/cdn">CDN in v3</a>',
      '<a href="https://designsystem.porsche.com/v4.11.0/">A release</a>',
      '<a href="https://designsystem.porsche.com/v4-preview/">A preview</a>',
      '<a href="https://designsystem.porsche.com/pr-47770/">Another pull request</a>',
      '<a href="https://designsystem.porsche.com/nightly/">Nightly</a>',
    ].join('');
    const missing = '<a href="https://designsystem.porsche.com/components/missing/">Missing</a>';
    const dir = createExport({ 'index.html': { body: `${leaving}${missing}` } });

    expect(findBrokenReferences(dir, '')).toEqual([
      {
        reference: 'https://designsystem.porsche.com/components/missing/',
        file: 'index.html',
        reason: 'resolves to /components/missing/, which the export lacks',
      },
    ]);
    expect(findBrokenReferences(dir, 'pr-4777')).toEqual([
      {
        reference: 'https://designsystem.porsche.com/components/missing/',
        file: 'index.html',
        reason: 'resolves to /components/missing/, outside /pr-4777/',
      },
    ]);
  });

  it('checks an absolute URL into the deployment of a release, whose base path is a deployment slug itself', () => {
    const body =
      '<a href="https://designsystem.porsche.com/v4/components/introduction/">Components</a>' +
      '<a href="https://designsystem.porsche.com/v4/components/missing/">Missing</a>';

    expect(findBrokenReferences(createExport({ 'index.html': { body } }), 'v4').map(({ reason }) => reason)).toEqual([
      'resolves to /v4/components/missing/, which the export lacks',
    ]);
  });

  it('accepts the base path without its trailing slash as the root, as next/link writes it for a release', () => {
    const body = '<a href="/v4.12.0-rc.1">Porsche Design System</a><a href="/v4.12.0-rc.10/">Another release</a>';

    expect(
      findBrokenReferences(createExport({ 'index.html': { body } }), 'v4.12.0-rc.1').map(({ reason }) => reason)
    ).toEqual(['resolves to /v4.12.0-rc.10/, outside /v4.12.0-rc.1/']);
  });
});
