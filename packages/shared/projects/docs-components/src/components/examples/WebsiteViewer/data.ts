/** The framework demo applications live in, and are deployed from, the examples repository, one branch per major. */
const GITHUB_TREE_BASE = 'https://github.com/porsche-design-system/examples/tree';
const GITHUB_PAGES_BASE = 'https://porsche-design-system.github.io/examples';

/** Where a demo application of the examples repository runs and where its source is, for a major version. */
export const getDemoApplicationUrls = (
  { sourceCodePath, viewPath }: { sourceCodePath: string; viewPath: string },
  majorVersion: number
): { view: `https://${string}`; source: `https://${string}` } => ({
  view: `${GITHUB_PAGES_BASE}/v${majorVersion}/${viewPath}`,
  source: `${GITHUB_TREE_BASE}/v${majorVersion}/${sourceCodePath}`,
});
