import { componentMeta } from '@porsche-design-system/component-meta';
import type { Output } from '@porsche-design-system/docs-components/markdown';
import type { DeprecationEntry, DeprecationSource, SourceCategory } from './types';

/**
 * The references of the index of deprecated APIs in a skill that is built from the Storefront's Markdown. The index
 * is derived from the meta packages, not from a page, so it names what documents a replacement by its Storefront
 * route, and the output of the skill says which file that is.
 */

/** The page that documents what replaces a deprecated API of a source; for a component, see `componentRoutes`. */
const SOURCE_ROUTES: Record<Exclude<SourceCategory, 'components'>, string> = {
  scss: 'scss/introduction',
  emotion: 'emotion/introduction',
  vanillaExtract: 'vanilla-extract/introduction',
  tailwindcss: 'tailwindcss/introduction',
  tokens: 'tokens/introduction',
  icons: 'components/icon/api',
  stylesheets: 'stylesheets/introduction',
};

/** The API page of a component: its own, or, for a component that is only valid in another, those of its parents. */
const componentRoutes = (tag: string): string[] => {
  const parents = [
    (componentMeta as Record<string, { requiredParent?: string | string[] }>)[tag]?.requiredParent ?? [],
  ];
  return [tag, ...parents.flat()].map((name) => `components/${name.replace(/^p-/, '')}/api`);
};

const routesOf = (entry: DeprecationEntry): string[] =>
  entry.source === 'components' ? componentRoutes(entry.owner ?? entry.identifier) : [SOURCE_ROUTES[entry.source]];

/**
 * The sources of the index with each reference as the file of the output that documents the replacement, from the
 * root of the skill: `references/components/accordion/api.md`. Fails for a reference the output has no file for, so
 * the index can't name a page that was renamed or left out.
 */
export const withOutputReferences = (
  sources: readonly DeprecationSource[],
  { pages, pathOf, definition }: Pick<Output, 'pages' | 'pathOf' | 'definition'>
): DeprecationSource[] => {
  const pageOf = new Map(pages.map((page) => [page.route, page]));
  const referenceOf = (entry: DeprecationEntry): string => {
    const routes = routesOf(entry);
    const page = routes.map((route) => pageOf.get(route)).find(Boolean);
    if (!page) {
      throw new Error(
        `Output "${definition.name}": the index of deprecated APIs names ${routes.join(' or ')} for ${entry.id}, ` +
          'which it has no file for.'
      );
    }
    return pathOf(page);
  };

  return sources.map((source) => ({
    ...source,
    entries: source.entries.map((entry) => (entry.reference ? { ...entry, reference: referenceOf(entry) } : entry)),
  }));
};
