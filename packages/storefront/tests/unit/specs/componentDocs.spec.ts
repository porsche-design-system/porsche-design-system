import fs from 'node:fs';
import path from 'node:path';
import { componentMeta } from '@porsche-design-system/component-meta';
import type { TagName } from '@porsche-design-system/shared';
import { describe, expect, it } from 'vitest';
import { appDir, getRenderedExampleIds, getStringsOf } from '../helpers/mdxDocs';

/**
 * A component's meta lists the ids of its examples for the skill; its pages import and render the same examples for the
 * Storefront. Both have to show the same examples, in the same order.
 */

const componentsDir = path.join(appDir, '(main)', 'components');

const components = fs
  .readdirSync(componentsDir)
  .filter((component) => fs.existsSync(path.join(componentsDir, component, `${component}.meta.ts`)))
  .sort();

/** `input-date` → the ids `inputDateMeta.<members>` lists in `input-date.meta.ts`. */
const fromMeta = (component: string, members: string[]): string[] =>
  getStringsOf(
    path.join(componentsDir, component, `${component}.meta.ts`),
    `${component.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())}Meta`,
    members
  );

/** The ids of the examples a page of the component renders with `element`, none without the page. */
const fromPage = (component: string, page: string, element: string): string[] => {
  const file = path.join(componentsDir, component, page, 'page.mdx');
  return fs.existsSync(file) ? getRenderedExampleIds(file, element) : [];
};

const byComponent = (getIds: (component: string) => string[]): Record<string, string[]> =>
  Object.fromEntries(components.map((component) => [component, getIds(component)]));

/** The API page of a component, nothing for a tag without pages of its own, such as a child component. */
const getApiPage = (tagName: string): string | undefined => {
  const file = path.join(componentsDir, tagName.replace(/^p-/, ''), 'api', 'page.mdx');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
};

/** Whether an API page renders the API of a tag: `<ComponentApi api={componentMeta['p-select-option']} />`. */
const rendersApiOf = (page: string, tagName: string): boolean =>
  page.includes(`<ComponentApi api={componentMeta['${tagName}']}`);

/** The APIs a page renders with `ComponentApi`, as it writes them, and whether each leaves its legend out. */
const getRenderedApis = (page: string): { api: string; showLegend: boolean }[] =>
  Array.from(page.matchAll(/<ComponentApi api=\{([^}]+)\}([^>]*)\/>/g), ([, api, props]) => ({
    api,
    showLegend: !props.includes('showLegend={false}'),
  }));

/** The APIs the `ComponentApiLegend` of a page explains, none without one. */
const getLegendApis = (page: string): string[] =>
  /<ComponentApiLegend\s+apis=\{\[([^\]]*(?:\['[^']*'\][^\]]*)*)\]\}/
    .exec(page)?.[1]
    .split(',')
    .map((api) => api.trim())
    .filter(Boolean) ?? [];

/** The tags that are only valid inside others, with those: `p-select-option` → `p-select`, `p-optgroup`. */
const childComponents = Object.entries(componentMeta).flatMap(([tagName, { requiredParent }]) =>
  requiredParent ? [{ tagName, parents: [requiredParent].flat() as string[] }] : []
);

describe('component docs', () => {
  it('find the meta of every component', () => {
    expect(components.length).toBeGreaterThan(50);
  });

  it('render the examples of their meta on the examples page, in its order', () => {
    expect(byComponent((component) => fromPage(component, 'examples', 'Example'))).toEqual(
      byComponent((component) => fromMeta(component, ['examples']))
    );
  });

  it('list the API of a child component on the API page of each parent that has one, or else on some API page', () => {
    const apiPages = components.flatMap((component) => getApiPage(`p-${component}`) ?? []);
    const missing = childComponents.flatMap(({ tagName, parents }) => {
      const parentPages = parents.flatMap((parent) => {
        const page = getApiPage(parent);
        return page === undefined ? [] : [{ parent, page }];
      });
      if (parentPages.length === 0) {
        return apiPages.some((page) => rendersApiOf(page, tagName)) ? [] : [`${tagName}: on no API page`];
      }
      return parentPages
        .filter(({ page }) => !rendersApiOf(page, tagName))
        .map(({ parent }) => `${tagName}: not on the API page of ${parent}`);
    });

    expect(childComponents.length).toBeGreaterThan(10);
    expect(missing, "Add `<ComponentApi api={componentMeta['<tag>']} />` under a heading of the page.").toEqual([]);
  });

  it('explain the flags of an API page once: the API itself, or one legend for the APIs of a page with several', () => {
    const wrong = components.flatMap((component) => {
      const page = getApiPage(`p-${component}`);
      if (page === undefined) {
        return [];
      }
      const apis = getRenderedApis(page);
      const legend = getLegendApis(page);
      const expected =
        apis.length > 1
          ? apis.every(({ showLegend }) => !showLegend) && legend.join() === apis.map(({ api }) => api).join()
          : apis.every(({ showLegend }) => showLegend) && legend.length === 0;
      return expected ? [] : [component];
    });

    expect(
      wrong,
      'A page with several APIs passes `showLegend={false}` to each and ends with `<ComponentApiLegend apis={[…]} />`, which lists them in their order.'
    ).toEqual([]);
  });

  it('say in a notification of their introduction that they are experimental or deprecated, and what to use instead', () => {
    const missing = components.flatMap((component) => {
      const { isDeprecated, isExperimental, deprecationMessage = '' } = componentMeta[`p-${component}` as TagName];
      const file = path.join(componentsDir, component, 'configurator', 'introduction.mdx');
      const introduction = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      const notification = (heading: string): string =>
        new RegExp(`<Notification heading="${heading}"[^>]*>([\\s\\S]*?)</Notification>`).exec(introduction)?.[1] ?? '';
      // The tags a deprecation message names are what to use instead: "Please use `p-heading` instead."
      const replacements = deprecationMessage.match(/`p-[\w-]+`/g) ?? [];
      return [
        ...(isExperimental && !notification('Experimental Component') ? [`${component}: experimental`] : []),
        ...(isDeprecated && !notification('Deprecated Component') ? [`${component}: deprecated`] : []),
        ...replacements
          .filter((replacement) => !notification('Deprecated Component').includes(replacement))
          .map((replacement) => `${component}: deprecated, use ${replacement}`),
      ];
    });

    expect(
      missing,
      'Start the introduction with `<Notification heading="Experimental Component" headingTag="h2" state="warning">`, or "Deprecated Component".'
    ).toEqual([]);
  });

  it('render the default example of their meta on the configurator page', () => {
    expect(byComponent((component) => fromPage(component, 'configurator', 'Configurator'))).toEqual(
      byComponent((component) => fromMeta(component, ['configurator']))
    );
  });
});
