import fs from 'node:fs';
import path from 'node:path';
import { load } from 'cheerio';
import { describe, expect, it } from 'vitest';
import { getStorefrontUrl } from '@/utils/storefrontUrl';
import { getPageTitle } from '../helpers/pageTitle';

/**
 * The tags Slack, Teams and the like build the preview of a shared link from, read from the export, which `test:unit`
 * builds first. The root layout names no `title` and no `description` in `openGraph` and `twitter`, so Next fills them
 * from the `metadata` of the page: a preview names the page that was shared.
 */

const distDir = path.resolve(import.meta.dirname, '../../../dist');

const SITE_NAME = 'Porsche Design System';

type LinkPreview = {
  title: string;
  description?: string;
  openGraph: { title?: string; description?: string; image?: string };
  twitter: { title?: string; description?: string; image?: string };
};

/** The pages of the export, without the ones of `examples/`, built by `packages/examples`, and Next's own `_next/`. */
const pageFiles = fs
  .readdirSync(distDir, { recursive: true, encoding: 'utf8' })
  .map((file) => file.split(path.sep).join('/'))
  .filter((file) => file.endsWith('.html') && !file.startsWith('examples/') && !file.startsWith('_next/'))
  .sort();

const readLinkPreview = (file: string): LinkPreview => {
  const html = fs.readFileSync(path.join(distDir, file), 'utf8');
  // Only the `<head>`: the icons of a page have a `<title>` of their own.
  const $ = load(html.slice(0, html.indexOf('</head>')));
  const meta = (selector: string): string | undefined => $(`meta[${selector}]`).attr('content');

  return {
    title: $('title').first().text(),
    description: meta('name="description"'),
    openGraph: {
      title: meta('property="og:title"'),
      description: meta('property="og:description"'),
      image: meta('property="og:image"'),
    },
    twitter: {
      title: meta('name="twitter:title"'),
      description: meta('name="twitter:description"'),
      image: meta('name="twitter:image"'),
    },
  };
};

const home = readLinkPreview('index.html');

describe('link previews', () => {
  it.each(['/components/button/configurator', '/must-know/accessibility/introduction'])(
    'names the page in the preview of %s',
    (route) => {
      const { title, description, openGraph, twitter } = readLinkPreview(`${route.slice(1)}/index.html`);

      expect(title).toBe(`${getPageTitle(route)} - ${SITE_NAME}`);
      expect(description).toBeTruthy();
      expect(description).not.toBe(home.description);
      expect(openGraph).toMatchObject({ title, description });
      expect(twitter).toMatchObject({ title, description });
    }
  );

  it('keeps the title and the description of the Storefront on the home page', () => {
    const { title, description, openGraph, twitter } = home;

    expect(title).toBe(SITE_NAME);
    expect(description).toMatch(/^Find all the fundamental UXI guidelines and pattern-based web components/);
    expect(openGraph).toMatchObject({ title, description });
    expect(twitter).toMatchObject({ title, description });
  });

  it('takes the title and the description of every page from its `<title>` and its description', () => {
    // Next's built-in not-found page puts a `<title>` of its own ahead of the metadata, which names the page as 404.
    const notFoundFiles = ['404.html', '404/index.html', '_not-found/index.html'];
    const differing = pageFiles.filter((file) => {
      if (notFoundFiles.includes(file)) {
        return false;
      }
      const { title, description, openGraph, twitter } = readLinkPreview(file);
      return (
        !title ||
        !description ||
        openGraph.title !== title ||
        twitter.title !== title ||
        openGraph.description !== description ||
        twitter.description !== description
      );
    });

    expect(pageFiles.length).toBeGreaterThan(0);
    expect(differing).toEqual([]);
  });

  it('shows the Porsche wordmark on every page, by its absolute URL', () => {
    const image = getStorefrontUrl('/assets/og-image.png');
    const withoutImage = pageFiles.filter((file) => {
      const { openGraph, twitter } = readLinkPreview(file);
      return openGraph.image !== image || twitter.image !== image;
    });

    expect(fs.existsSync(path.join(distDir, 'assets/og-image.png'))).toBe(true);
    expect(withoutImage).toEqual([]);
  });
});
