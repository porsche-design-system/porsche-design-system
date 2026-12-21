import type { Page } from '@playwright/test';
import { expect, test } from '@porsche-design-system/testing/playwright';
import { setContentWithDesignSystem, setProperty, waitForStencilLifecycle } from '../helpers';

const tagNames = ['p-modal', 'p-flyout', 'p-sheet', 'p-drilldown'] as const;
type DialogTagName = (typeof tagNames)[number];

const getOuter = (page: Page) => page.locator('#outer');
const getInner = (page: Page) => page.locator('#inner');
const getBody = (page: Page) => page.locator('body');

const getMarkup = (tagName: DialogTagName, id: string, content = ''): string => {
  switch (tagName) {
    case 'p-drilldown':
      // the items of a drilldown are hidden until they are active, so the other dialog is placed next to it
      return `<p-drilldown id="${id}">
  <p-drilldown-item identifier="item-1" label="item-1">
    <p-drilldown-link href="#some-anchor">Some anchor</p-drilldown-link>
  </p-drilldown-item>
</p-drilldown>
${content}`;
    case 'p-flyout':
      return `<p-flyout id="${id}">Some Content ${content}</p-flyout>`;
    default:
      // without an accessible name p-modal and p-sheet log a warning
      return `<${tagName} id="${id}" aria="{'aria-label': 'Some Heading'}">Some Content ${content}</${tagName}>`;
  }
};

const initDialogs = (page: Page, outer: DialogTagName, inner: DialogTagName): Promise<void> =>
  setContentWithDesignSystem(page, getMarkup(outer, 'outer', getMarkup(inner, 'inner')));

const setOpen = async (page: Page, id: 'outer' | 'inner', open: boolean): Promise<void> => {
  await setProperty(page.locator(`#${id}`), 'open', open);
  await waitForStencilLifecycle(page);
};

for (const outer of tagNames) {
  for (const inner of tagNames) {
    test.describe(`${inner} within ${outer}`, () => {
      test('should keep the page locked until the last dialog is closed', async ({ page }) => {
        await initDialogs(page, outer, inner);
        await expect(getBody(page)).toHaveCSS('overflow', 'visible');

        await setOpen(page, 'outer', true);
        await setOpen(page, 'inner', true);
        await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

        await setOpen(page, 'inner', false);
        await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

        await setOpen(page, 'outer', false);
        await expect(getBody(page)).toHaveCSS('overflow', 'visible');
      });

      test('should keep the page locked when the closed dialog is removed', async ({ page }) => {
        await initDialogs(page, outer, inner);
        await setOpen(page, 'outer', true);
        await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

        await getInner(page).evaluate((el) => el.remove());
        await waitForStencilLifecycle(page);
        await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

        await setOpen(page, 'outer', false);
        await expect(getBody(page)).toHaveCSS('overflow', 'visible');
      });
    });
  }
}

test('should keep the page locked when a closed dialog renders again', async ({ page }) => {
  await initDialogs(page, 'p-flyout', 'p-modal');
  await setOpen(page, 'outer', true);
  await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

  // p-modal renders again when its children change
  await getInner(page).evaluate((el) => el.append(document.createElement('p')));
  await waitForStencilLifecycle(page);
  await expect(getBody(page)).toHaveCSS('overflow', 'hidden');
});

test('should unlock the page when an open dialog is removed while another one is closed', async ({ page }) => {
  await initDialogs(page, 'p-flyout', 'p-modal');
  await setOpen(page, 'outer', true);
  await setOpen(page, 'inner', true);
  await setOpen(page, 'inner', false);
  await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

  await getOuter(page).evaluate((el) => el.remove());
  await waitForStencilLifecycle(page);
  await expect(getBody(page)).toHaveCSS('overflow', 'visible');
});
