import type { PageExample } from '@porsche-design-system/examples';
import { mediaPath } from '@porsche-design-system/examples-pages';
import { withBasePath } from './getBasePath';

/**
 * The patterns and templates of the catalogue (`@porsche-design-system/examples`), as the storefront serves them.
 *
 * Two halves come from the examples package. The built pages are copied from `dist-site/` to `public/examples/` in the
 * `prebuild` (`scripts/copyExamples.ts`), and `WebsiteViewer` frames them from there. Every example – its meta and the
 * files of its project, which the code view shows and StackBlitz opens – is imported by the page that shows it
 * (`@porsche-design-system/examples/<id>`) and rendered by `Example` instead, at build time.
 *
 * Both are free of any storefront slug, because one build is deployed under several of them – `release.yml` rebuilds
 * the storefront from one artifact for `/v4.8.0/` and for `/v4/` – so the slug is inserted here, for exactly the build
 * that is deployed under it.
 *
 * Server only: `mediaPath` comes from the entry of `@porsche-design-system/examples-pages`, which holds every example. A
 * client component is handed the example it shows, and adds the origin with `withMediaOrigin()` from
 * `exampleMediaOrigin.ts`.
 */

/** Where this deployment serves the media of the examples: `/examples/media/` → `/v4/examples/media/`. */
export const getExampleMediaPath = (basePath: string): string => withBasePath(mediaPath as `/${string}`, basePath);

/**
 * Puts the storefront slug in front of every media path: `/examples/media/718.webp` → `/v4/examples/media/718.webp`.
 *
 * Applied to the pages the iframe frames and to the files of the examples alike, so both reference the media of the
 * deployment they are part of. Without a basePath, as in local development, the path is already right.
 */
export const insertBasePath = (content: string, basePath: string): string =>
  basePath ? content.replaceAll(mediaPath, getExampleMediaPath(basePath)) : content;

/**
 * The URL of an example in this deployment, its `url` below the slug: `/examples/patterns/header/overlay/index.html` →
 * `/v4/examples/patterns/header/overlay/index.html`.
 *
 * The file is named, not the folder: the examples are static files in `public/`, and `next dev` serves those by their
 * exact path only – `/examples/…/overlay/` answers 404 there, while the static hosts would resolve it.
 */
export const getExampleUrl = ({ url }: Pick<PageExample, 'url'>, basePath: string): string =>
  withBasePath(url as `/${string}`, basePath);

/** A pattern or template as this deployment shows it: the media of its files below the slug. */
export const toDeployedExample = <Example extends PageExample>(example: Example, basePath: string): Example => {
  return {
    ...example,
    files: Object.fromEntries(
      Object.entries(example.files).map(([file, content]) => [file, insertBasePath(content, basePath)])
    ),
  };
};

/**
 * Text that names the media of the examples from the root, such as the code of an example, with their absolute URLs in
 * a deployment: `/examples/media/718.webp` → `https://designsystem.porsche.com/v4/examples/media/718.webp`. For what
 * is read outside the Storefront, as its Markdown is, so the code works where it is copied to.
 *
 * @param baseUrl the deployment, with its slug: `https://designsystem.porsche.com/v4`.
 */
export const withMediaUrls = (content: string, baseUrl: string): string =>
  content.replaceAll(mediaPath, `${baseUrl}${mediaPath}`);
