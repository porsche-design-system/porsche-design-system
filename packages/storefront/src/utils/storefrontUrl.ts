import { getBasePath, withBasePath } from '@/utils/getBasePath';

/** Where the Storefront is deployed; every build below a base path of its own, e.g. `/v4` or `/pr-4777`. */
export const STOREFRONT_ORIGIN = 'https://designsystem.porsche.com';

/**
 * The absolute URL of a path of this deployment: `/assets/og-image.png` →
 * `https://designsystem.porsche.com/pr-4777/assets/og-image.png`. Without a path, the deployment's root, without a
 * trailing slash.
 */
export const getStorefrontUrl = (path: '' | `/${string}` = '', basePath = getBasePath()): string =>
  path
    ? `${STOREFRONT_ORIGIN}${withBasePath(path, basePath)}`
    : basePath
      ? `${STOREFRONT_ORIGIN}/${basePath}`
      : STOREFRONT_ORIGIN;
