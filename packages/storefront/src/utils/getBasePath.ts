/**
 * Returns the base path for the application based on the GitHub branch.
 *
 * Behavior:
 * - If the GitHub branch is `'main'`, returns `'nightly'`.
 * - Otherwise, returns the current branch name from `process.env.NEXT_PUBLIC_BASE_PATH`.
 * - If `NEXT_PUBLIC_BASE_PATH` is not defined, returns empty string ''.
 *
 * Notes:
 * - The returned path does **not** include leading or trailing slashes.
 *
 * @returns {string} The base path to use in routing or deployment, or '' if the branch name is not available.
 */
export const getBasePath = (): string => {
  if (process.env.NEXT_PUBLIC_BASE_PATH) {
    // Use branch name as base path expect for main where it needs to be nightly
    if (process.env.NEXT_PUBLIC_BASE_PATH === 'main') return 'nightly';
    return process.env.NEXT_PUBLIC_BASE_PATH;
  }
  return '';
};

/**
 * A path from the root, below the deployment's base path: `/assets/stackblitz-fork.png` →
 * `/pr-4777/assets/stackblitz-fork.png`. For every URL `next/link` doesn't render: images, icons, downloads and files.
 * Each deployment is built with its own base path, so this resolves at build time and needs no `<base>`.
 *
 * @param basePath the deployment's; this build's by default.
 */
export const withBasePath = (path: `/${string}`, basePath = getBasePath()): string =>
  basePath ? `/${basePath}${path}` : path;
