import { register } from 'node:module';

/**
 * Runtime shim for the build:skills generator, loaded via
 * `node --import tsx --import ./scripts/skill-mdx-loader.mjs`. It turns each `.mdx` into its parsed
 * mdast tree rather than a compiled React component: the prose is serialized to markdown structurally
 * (see `renderMdxToMarkdown.ts`), so the MDX's own imports (e.g. `TableOfContents` → the react
 * wrapper) are parsed but never executed.
 *
 * Everything else the generator loads is data and needs no built framework wrapper; a test of the
 * skills project (`tests/specs/gates/wrapperFree.spec.ts`) fails as soon as it requests one.
 *
 * Registered after `tsx`, so the hooks only handle `.mdx` and pass everything else on to it.
 */
register('./skill-mdx-hooks.mjs', import.meta.url);
