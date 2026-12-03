import { getBasePath } from '@/utils/getBasePath';

/** Where the Storefront is deployed; every build below a base path of its own, e.g. `/v4` or `/pr-4777`. */
export const STOREFRONT_ORIGIN = 'https://designsystem.porsche.com';

/**
 * The absolute URL of a path of this deployment: `developing/react/getting-started.md` →
 * `https://designsystem.porsche.com/pr-4777/developing/react/getting-started.md`. Without a path, the deployment's root,
 * without a trailing slash.
 */
export const getStorefrontUrl = (path = ''): string => {
  const basePath = getBasePath();
  return [STOREFRONT_ORIGIN, ...(basePath ? [basePath] : []), ...(path ? [path] : [])].join('/');
};
