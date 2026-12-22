import type { Page } from '@playwright/test';
import { expect, test } from '@porsche-design-system/testing/playwright';
import { setContentWithDesignSystem, setProperty, waitForStencilLifecycle } from '../helpers';

const tagNames = ['p-modal', 'p-flyout', 'p-sheet', 'p-drilldown'] as const;
type DialogTagName = (typeof tagNames)[number];

const getHost = (page: Page) => page.locator('#host');
const getDialog = (page: Page) => page.locator('#host dialog');
const getBody = (page: Page) => page.locator('body');
const isModal = (page: Page): Promise<boolean> => getDialog(page).evaluate((el) => el.matches(':modal'));

const getMarkup = (tagName: DialogTagName): string => {
  switch (tagName) {
    case 'p-drilldown':
      return `<p-drilldown id="host">
  <p-drilldown-item identifier="item-1" label="item-1">
    <p-drilldown-link href="#some-anchor">Some anchor</p-drilldown-link>
  </p-drilldown-item>
</p-drilldown>`;
    case 'p-flyout':
      return '<p-flyout id="host">Some Content</p-flyout>';
    default:
      // without an accessible name p-modal and p-sheet log a warning
      return `<${tagName} id="host" aria="{'aria-label': 'Some Heading'}">Some Content</${tagName}>`;
  }
};

const initDialog = (page: Page, tagName: DialogTagName): Promise<void> =>
  setContentWithDesignSystem(page, `<div id="source">${getMarkup(tagName)}</div><div id="target"></div>`);

const setOpen = async (page: Page, open: boolean): Promise<void> => {
  await setProperty(getHost(page), 'open', open);
  await waitForStencilLifecycle(page);
};

// what a framework does when it moves or reorders an element
const moveHost = async (page: Page): Promise<void> => {
  await getHost(page).evaluate((el) => {
    const target = document.getElementById('target');
    if (!target) throw new Error('#target not found');
    target.append(el);
  });
  await waitForStencilLifecycle(page);
};

for (const tagName of tagNames) {
  test.describe(tagName, () => {
    test('should stay modal and keep the page locked when it is moved within the DOM while open', async ({ page }) => {
      await initDialog(page, tagName);
      await setOpen(page, true);
      expect(await isModal(page)).toBe(true);
      await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

      await moveHost(page);
      expect(await isModal(page)).toBe(true);
      await expect(getBody(page)).toHaveCSS('overflow', 'hidden');
      // the browser drops the focus of an element that is removed, the dialog has to take it again
      expect(await page.evaluate(() => document.activeElement?.id)).toBe('host');

      await setOpen(page, false);
      await expect(getBody(page)).toHaveCSS('overflow', 'visible');
      // browsers without the overlay transition keep the dialog in the top layer until it has faded out
      await expect.poll(() => isModal(page)).toBe(false);
    });

    test('should open as a modal after it was moved within the DOM while it closes', async ({ page }) => {
      await initDialog(page, tagName);
      await setOpen(page, true);

      // browsers without the overlay transition close the dialog only once it has faded out, so move it before that
      await getHost(page).evaluate(async (el) => {
        const target = document.getElementById('target');
        if (!target) throw new Error('#target not found');
        (el as HTMLElement & { open: boolean }).open = false;
        await (el as HTMLElement & { componentOnReady: () => Promise<unknown> }).componentOnReady();
        await new Promise((resolve) => requestAnimationFrame(resolve));
        target.append(el);
      });
      await waitForStencilLifecycle(page);
      await expect(getBody(page)).toHaveCSS('overflow', 'visible');
      expect(await isModal(page)).toBe(false);

      await setOpen(page, true);
      expect(await isModal(page)).toBe(true);
      await expect(getBody(page)).toHaveCSS('overflow', 'hidden');
    });
  });
}
