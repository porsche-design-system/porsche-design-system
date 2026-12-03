/**
 * The examples write their media as an app does, relative to it: `assets/lights.jpg`. The Storefront serves them from
 * `public/assets/`, below the base path it is deployed under, and has no `<base>` to resolve a relative path against. So
 * where it renders an example live, the media resolve against the base path the Storefront is built for,
 * `NEXT_PUBLIC_BASE_PATH`, as its own `getBasePath` reads it; the code the example shows keeps `assets/…`.
 */

// Declared here instead of through @types/node: Next replaces exactly this expression at build time.
declare const process: { env: { NEXT_PUBLIC_BASE_PATH?: string } };

/** Where the Storefront serves the media of the examples: `/pr-4777/assets`, or `/assets` without a base path. */
export const getExampleAssetsPath = (): string => {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH;
  return `${basePath ? `/${basePath}` : ''}/assets`;
};

const RELATIVE_ASSET = /(^|[\s,])assets\//g;

/**
 * A value with the media of an example, resolved below the Storefront's base path: `assets/lights.jpg` →
 * `/pr-4777/assets/lights.jpg`. Every URL of a `srcSet` is resolved; anything else stays as it is.
 */
export const resolveExampleAsset = (value: string): string =>
  value.replace(RELATIVE_ASSET, `$1${getExampleAssetsPath()}/`);
