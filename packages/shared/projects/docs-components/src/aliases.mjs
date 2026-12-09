import fs from 'node:fs';
import path from 'node:path';

const COMPONENTS_DIR = path.join(import.meta.dirname, 'components');

/**
 * Every component of the package by its subpath, `content/Notification`, as MDX imports it:
 * `@porsche-design-system/docs-components/content/Notification`.
 *
 * @returns {string[]}
 */
export const getComponentPaths = () =>
  fs
    .readdirSync(COMPONENTS_DIR, { withFileTypes: true })
    .filter((topic) => topic.isDirectory())
    .flatMap((topic) =>
      fs
        .readdirSync(path.join(COMPONENTS_DIR, topic.name), { withFileTypes: true })
        .filter((component) => component.isDirectory())
        .map((component) => `${topic.name}/${component.name}`)
    )
    .sort();

/**
 * Maps every component of the package to its React implementation in a folder of the same path below
 * `reactComponentsDir`, for a bundler's resolve aliases. The package itself exports the Markdown implementation, which
 * Node resolves; the Storefront, which renders React, aliases each component to its own implementation.
 *
 * @param {string} reactComponentsDir e.g. `./src/components/mdx`
 * @returns {Record<string, string>} `@porsche-design-system/docs-components/content/Notification` →
 *   `./src/components/mdx/content/Notification/index.ts`
 */
export const getReactAliases = (reactComponentsDir) =>
  Object.fromEntries(
    getComponentPaths().map((component) => [
      `@porsche-design-system/docs-components/${component}`,
      `${reactComponentsDir}/${component}/index.ts`,
    ])
  );
