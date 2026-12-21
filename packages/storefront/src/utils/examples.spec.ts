import fs from 'node:fs';
import path from 'node:path';
import { examples } from '@porsche-design-system/examples';
import { mediaPath } from '@porsche-design-system/examples-pages';
import { describe, expect, it } from 'vitest';
import { followsStorefrontColorScheme, withColorScheme } from './exampleColorScheme';
import { withMediaOrigin } from './exampleMediaOrigin';
import { getExampleMediaPath, getExampleUrl, insertBasePath, toDeployedExample, withMediaUrls } from './examples';

describe('insertBasePath()', () => {
  const html = `<img src="${mediaPath}718.webp" /><video poster="${mediaPath}mood.webp"></video>`;

  it('puts the slug in front of every media path', () => {
    expect(insertBasePath(html, 'v4')).toBe(
      '<img src="/v4/examples/media/718.webp" /><video poster="/v4/examples/media/mood.webp"></video>'
    );
  });

  it('works for a pinned release and a pull request preview alike', () => {
    expect(insertBasePath(html, 'v4.8.0')).toContain('src="/v4.8.0/examples/media/718.webp"');
    expect(insertBasePath(html, 'pr-1234')).toContain('src="/pr-1234/examples/media/718.webp"');
  });

  it('leaves the path alone without a basePath, where it is already right', () => {
    expect(insertBasePath(html, '')).toBe(html);
  });
});

describe('getExampleUrl()', () => {
  it('addresses an example below the slug of this deployment', () => {
    expect(getExampleUrl(examples['patterns/header/overlay'], 'v4')).toBe(
      '/v4/examples/patterns/header/overlay/index.html'
    );
  });

  it('addresses an example at the root without a basePath', () => {
    expect(getExampleUrl(examples['patterns/footer/simple'], '')).toBe('/examples/patterns/footer/simple/index.html');
  });
});

describe('getExampleMediaPath()', () => {
  it('serves the media below the slug of this deployment', () => {
    expect(getExampleMediaPath('v4')).toBe('/v4/examples/media/');
    expect(getExampleMediaPath('')).toBe(mediaPath);
  });
});

describe('toDeployedExample()', () => {
  it('returns the example as the package exports it, its media below the slug', () => {
    const { files, ...meta } = examples['templates/landing-page'];
    const example = toDeployedExample(examples['templates/landing-page'], 'v4');

    expect(example).toMatchObject(meta);
    expect(Object.keys(example.files)).toEqual(Object.keys(files));
    expect(files['index.html']).toContain(`"${mediaPath}`);
    expect(example.files['index.html']).toContain('"/v4/examples/media/');
    expect(example.files['index.html']).not.toContain(`"${mediaPath}`);
  });
});

describe('withMediaUrls()', () => {
  it('names the media by their URLs in this deployment, for what is read outside the Storefront', () => {
    const code = `<img src="${mediaPath}718.webp" /> <video poster="${mediaPath}911.webp"></video>`;

    expect(withMediaUrls(code, 'https://designsystem.porsche.com/v4')).toBe(
      '<img src="https://designsystem.porsche.com/v4/examples/media/718.webp" /> ' +
        '<video poster="https://designsystem.porsche.com/v4/examples/media/911.webp"></video>'
    );
    expect(withMediaUrls(code, 'https://designsystem.porsche.com')).toContain(
      '"https://designsystem.porsche.com/examples/media/718.webp"'
    );
  });
});

describe('withMediaOrigin()', () => {
  const project = {
    title: 'Header: Overlay',
    description: 'Description',
    files: {
      'index.html': '<img src="/v4/examples/media/718.webp" /><video poster="/v4/examples/media/mood.webp"></video>',
      'main.js': "import './style.css';\n",
    },
  };

  it('puts the origin in front of every media path, because StackBlitz loads them cross-origin', () => {
    expect(withMediaOrigin(project, 'https://example.com', '/v4/examples/media/').files['index.html']).toBe(
      '<img src="https://example.com/v4/examples/media/718.webp" /><video poster="https://example.com/v4/examples/media/mood.webp"></video>'
    );
  });

  it('leaves every other file and the project itself untouched', () => {
    const result = withMediaOrigin(project, 'https://example.com', '/v4/examples/media/');

    expect(result.files['main.js']).toBe(project.files['main.js']);
    expect(result.title).toBe(project.title);
    expect(project.files['index.html']).toContain('src="/v4/examples/media/718.webp"');
  });
});

describe('withColorScheme()', () => {
  const tile = examples['patterns/tile/category'];
  const landingPage = examples['templates/landing-page'];

  it('follows the scheme of the storefront only for an example built for the dark scheme as well', () => {
    expect(followsStorefrontColorScheme(tile)).toBe(true);
    expect(followsStorefrontColorScheme(landingPage)).toBe(false);
  });

  it('puts the scheme of the storefront on the <html> of such an example, and leaves the source without one', () => {
    expect(tile.files['index.html']).toContain('<html lang="en">');
    expect(withColorScheme(tile, 'scheme-dark').files['index.html']).toContain('<html lang="en" class="scheme-dark">');
    expect(withColorScheme(tile, 'scheme-light-dark').files['index.html']).toContain(
      '<html lang="en" class="scheme-light-dark">'
    );
    expect(tile.files['index.html']).not.toContain('class="scheme-dark"');
  });

  it('leaves an example built for the light scheme only and every other file untouched', () => {
    expect(withColorScheme(landingPage, 'scheme-dark')).toBe(landingPage);
    expect(withColorScheme(tile, 'scheme-dark').files['main.js']).toBe(tile.files['main.js']);
  });
});

describe('client components', () => {
  const storefrontDir = path.resolve(import.meta.dirname, '../..');
  // The Storefront's own, and the React implementations of the components MDX uses.
  const clientFiles = ['src', path.join('projects', 'docs-components', 'src')]
    .flatMap((dir) =>
      (fs.readdirSync(path.join(storefrontDir, dir), { recursive: true }) as string[]).map((file) =>
        path.join(dir, file)
      )
    )
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.spec.ts'))
    .map((file) => [file, fs.readFileSync(path.join(storefrontDir, file), 'utf8')] as const)
    .filter(([, source]) => /^\s*['"]use client['"]/.test(source));

  it('should be found', () => {
    expect(clientFiles.map(([file]) => file)).toContain(
      path.join('projects', 'docs-components', 'src', 'components', 'examples', 'WebsiteViewer', 'WebsiteViewer.tsx')
    );
  });

  // The package export holds every example – a value import would bundle all of them into the client.
  it('should import no example data', () => {
    const offenders = clientFiles.filter(([, source]) =>
      Array.from(source.matchAll(/^import\s+(?!type\s)[^;]*?from\s+'([^']+)'/gm), ([, from]) => from).some(
        (from) =>
          from === '@porsche-design-system/examples' ||
          /^@porsche-design-system\/examples[-/]/.test(from) ||
          from === '@/utils/examples'
      )
    );

    expect(offenders.map(([file]) => file)).toEqual([]);
  });
});
