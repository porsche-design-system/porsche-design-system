import fs from 'node:fs';
import path from 'node:path';
import { componentMeta } from '@porsche-design-system/component-meta';
import type { TagName } from '@porsche-design-system/shared';
import { describe, expect, it } from 'vitest';
import { appDir, getRenderedExampleIds } from '../helpers/mdxDocs';

/**
 * What the pages of every component have in common: the default example on the configurator page, the API of a child
 * component on the API page of its parent, the legend of an API and the notification of a component's status.
 */

const componentsDir = path.join(appDir, '(main)', 'components');

const components = fs
  .readdirSync(componentsDir)
  .filter((component) => fs.existsSync(path.join(componentsDir, component, 'configurator', 'page.mdx')))
  .sort();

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
  new RegExp(`<ComponentApi\\s+api=\\{componentMeta\\['${tagName}'\\]\\}`).test(page);

/** The APIs a page renders with `ComponentApi`, as it writes them, and whether each leaves its legend out. */
const getRenderedApis = (page: string): { api: string; showLegend: boolean }[] =>
  Array.from(page.matchAll(/<ComponentApi\s+api=\{([^}]+)\}([^>]*)\/>/g), ([, api, props]) => ({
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
  it('find the pages of every component', () => {
    expect(components.length).toBeGreaterThan(50);
  });

  it('render examples of their own on the examples page', () => {
    const foreign = components.flatMap((component) =>
      fromPage(component, 'examples', 'Example')
        .filter((id) => !id.startsWith(`components/${component}/`))
        .map((id) => `${component}: ${id}`)
    );

    expect(foreign).toEqual([]);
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

  it('render their default example on the configurator page', () => {
    expect(byComponent((component) => fromPage(component, 'configurator', 'Configurator'))).toEqual(
      byComponent((component) => [`components/${component}/default`])
    );
  });
});
