/**
 * The base path this build of the Storefront is deployed under, without slashes: `pr-4777`, `nightly`, `v4`. Or `''`
 * for a build at the root, as in local development.
 *
 * It is the slug of the deployment, which the workflows resolve once and pass as `NEXT_PUBLIC_BASE_PATH`. Next inlines
 * that expression into the client bundles too, so the live examples read the same variable
 * (`@porsche-design-system/story-generator/assets`).
 */
export const getBasePath = (): string => process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/**
 * A path from the root, below the deployment's base path: `/assets/stackblitz-fork.png` →
 * `/pr-4777/assets/stackblitz-fork.png`. For every URL `next/link` doesn't render: images, icons, downloads and files.
 * Each deployment is built with its own base path, so this resolves at build time and needs no `<base>`.
 *
 * @param basePath the deployment's; this build's by default.
 */
export const withBasePath = (path: `/${string}`, basePath = getBasePath()): string =>
  basePath ? `/${basePath}${path}` : path;
