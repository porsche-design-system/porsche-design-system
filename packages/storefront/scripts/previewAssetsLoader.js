/**
 * A loader for the live previews of the framework examples (`packages/examples/projects/framework/generated/previews`),
 * which `next.config.ts` registers. A preview writes its media from the root, `/assets/718.png`, and can't add the base
 * path itself: it is generated code, with URLs in data at module scope too. So the base path this build is deployed
 * under is inserted here, when the preview is compiled – as `insertBasePath` does for the patterns and templates.
 *
 * Only a URL that starts with `/assets/` is changed, as a string, a template or a candidate of a `srcSet`.
 */
const ROOT_ASSET = /(["'`\s,])\/assets\//g;

/** `'/assets/718.png'` → `'/pr-4777/assets/718.png'`; without a base path the source is already right. */
const insertBasePath = (source, basePath) => (basePath ? source.replace(ROOT_ASSET, `$1/${basePath}/assets/`) : source);

module.exports = function previewAssetsLoader(source) {
  return insertBasePath(source, this.getOptions().basePath);
};
module.exports.insertBasePath = insertBasePath;
