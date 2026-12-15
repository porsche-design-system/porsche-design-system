import fs from 'node:fs';
import path from 'node:path';
import { STOREFRONT_ORIGIN as ORIGIN } from '../src/utils/storefrontUrl';

/**
 * Checks that every reference in the exported HTML of the Storefront resolves to a file of the export, the way a browser
 * resolves it: against the page's URL before `<base>`, as React's image preloads in `<head>` are, and against `<base>`
 * after it. Every deployment is built for its own base path, so in a build for `/pr-4777` a reference must stay below
 * it; one that falls outside, such as a path from the root without the base path, is broken there. An absolute URL to
 * the Storefront's origin is checked like any other reference, unless it leaves this deployment on purpose: for the
 * origin's root, where the latest release is, or for another deployment, e.g. the documentation of an earlier major.
 */

export type BrokenReference = { reference: string; file: string; reason: string };

/** References that leave the deployment on purpose: the banner of an earlier release links the latest one at `/`. */
const LEAVES_THE_DEPLOYMENT = new Set(['/']);

/** A path into a deployment by its slug: a major or a release (`/v3`, `/v4.11.0`), a preview, a pull request, nightly. */
const DEPLOYMENT = /^\/(?:v\d[^/]*|pr-\d+|nightly)(?:\/|$)/;

// Case-insensitive: React writes `srcSet`, and `imageSrcSet` on the preload of a responsive image.
const ATTRIBUTE = /\s(src|href|poster|content|srcset|imagesrcset)="([^"]*)"/gi;
const BASE = /<base href="([^"]*)"[^>]*>/;

/** The URL a file of the export is served at: `developing/react/index.html` → `/pr-4777/developing/react/`. */
const pageUrl = (file: string, prefix: string): string =>
  `${ORIGIN}${prefix}${file.replace(/(^|\/)index\.html$/, '$1')}`;

const servesFile = (outDir: string, pathname: string): boolean => {
  const target = path.join(outDir, decodeURIComponent(pathname));
  return /\.[a-z\d]+$/i.test(pathname)
    ? fs.existsSync(target)
    : fs.existsSync(path.join(target, 'index.html')) || fs.existsSync(`${target.replace(/\/$/, '')}.html`);
};

/**
 * The values of an attribute, by its lowercase name, that are URLs: each candidate of a `srcset` or `imagesrcset`, a
 * `content` only if it's an absolute URL.
 */
const urlsOf = (attribute: string, value: string): string[] => {
  if (attribute === 'srcset' || attribute === 'imagesrcset') {
    return value.split(',').map((candidate) => candidate.trim().split(/\s+/)[0]);
  }
  if (attribute === 'content') {
    return value.startsWith(`${ORIGIN}/`) ? [value] : [];
  }
  return [value];
};

/**
 * Every reference in the HTML below `outDir` that doesn't resolve to a file of the export, deployed below `basePath`.
 * The pages of `examples/`, built by `packages/examples`, and Next's own `_next/` are left out.
 */
export const findBrokenReferences = (outDir: string, basePath: string): BrokenReference[] => {
  const prefix = basePath ? `/${basePath}/` : '/';
  const broken = new Map<string, BrokenReference>();
  const served = new Map<string, boolean>();
  const isServed = (pathname: string): boolean => {
    if (!served.has(pathname)) {
      served.set(pathname, servesFile(outDir, pathname));
    }
    return served.get(pathname) as boolean;
  };
  const files = fs
    .readdirSync(outDir, { recursive: true, encoding: 'utf8' })
    .map((file) => file.split(path.sep).join('/'))
    .filter((file) => file.endsWith('.html') && !file.startsWith('examples/') && !file.startsWith('_next/'));

  for (const file of files) {
    const source = fs.readFileSync(path.join(outDir, file), 'utf8');
    const page = pageUrl(file, prefix);
    const baseMatch = BASE.exec(source);
    const base = baseMatch ? new URL(baseMatch[1], page).href : page;
    // Without the `<base>` element itself, whose `href` is no reference; what followed it still starts at its index.
    const html = baseMatch ? source.replace(baseMatch[0], '') : source;

    for (const match of html.matchAll(ATTRIBUTE)) {
      const resolveAgainst = baseMatch && match.index >= baseMatch.index ? base : page;
      for (const reference of urlsOf(match[1].toLowerCase(), match[2])) {
        if (!reference || reference.startsWith('#') || /^(mailto|tel|data|javascript):/i.test(reference)) {
          continue;
        }
        const url = new URL(reference, resolveAgainst);
        // `next/link` drops the trailing slash of a path whose last segment looks like a file, so in a release
        // (`/v4.12.0-rc.1`) it writes the root without one. The host redirects it to the root.
        const pathname = basePath && url.pathname === `/${basePath}` ? prefix : url.pathname;
        const isAbsolute = /^[a-z][a-z\d+.-]*:/i.test(reference);
        const isOtherDeployment = DEPLOYMENT.test(pathname) && (!basePath || !pathname.startsWith(prefix));
        if (
          url.origin !== ORIGIN ||
          (isAbsolute && (pathname === '/' || isOtherDeployment)) ||
          LEAVES_THE_DEPLOYMENT.has(reference) ||
          broken.has(pathname)
        ) {
          continue;
        }
        if (!pathname.startsWith(prefix)) {
          broken.set(pathname, { reference, file, reason: `resolves to ${pathname}, outside ${prefix}` });
        } else if (!isServed(pathname.slice(prefix.length))) {
          broken.set(pathname, { reference, file, reason: `resolves to ${pathname}, which the export lacks` });
        }
      }
    }
  }
  return [...broken.values()];
};
