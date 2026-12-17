import { expect, test } from '@porsche-design-system/testing/playwright';

test('should have working home page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[slot="title"]')).toContainText('Porsche Design System');
});

test('should keep the navigation sidebar in line with the layout of the canvas', async ({ page }) => {
  const canvas = page.locator('p-canvas');

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/');
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', true);

  // p-canvas switches to its narrow layout below 1000px
  await page.setViewportSize({ width: 999, height: 900 });
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);

  await page.reload();
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);

  await page.setViewportSize({ width: 1000, height: 900 });
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', true);
});

test('should lock the page while the navigation sidebar is open below 1000px and focus the page after navigating', async ({
  page,
}) => {
  const canvas = page.locator('p-canvas');
  const main = canvas.locator('main');

  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto('/');
  await expect(main).not.toHaveAttribute('inert');

  // A click before the page is hydrated emits the event to nobody, so it is repeated until the sidebar is open.
  await expect(async () => {
    const isOpen = (): Promise<boolean> =>
      canvas.evaluate((el: HTMLElement & { sidebarStartOpen?: boolean }) => el.sidebarStartOpen === true);
    if (!(await isOpen())) {
      await canvas.locator('header').getByRole('button', { name: 'Open navigation sidebar' }).click({ timeout: 1000 });
    }
    expect(await isOpen()).toBe(true);
  }).toPass();
  await expect(main).toHaveAttribute('inert');

  const navigation = page.getByRole('navigation', { name: 'Main' });
  await navigation.getByText('Components', { exact: true }).click();
  await navigation.locator('a[href$="/components/introduction/"]').click();

  await expect(page).toHaveURL(/\/components\/introduction\/$/);
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);
  await expect(main).not.toHaveAttribute('inert');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('should move the focus to the toggle of the navigation sidebar when the sidebar closes below 1000px', async ({
  page,
}) => {
  const canvas = page.locator('p-canvas');

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/');
  // the open sidebar takes the focus once the canvas has rendered it, until then it is inert
  await expect(canvas.locator('aside').first()).not.toHaveAttribute('inert');
  const summary = page.getByRole('navigation', { name: 'Main' }).locator('p-accordion summary').first();
  await summary.focus();
  await expect(summary).toBeFocused();

  // as a narrower window or a higher zoom level does
  await page.setViewportSize({ width: 999, height: 900 });

  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);
  await expect(canvas.locator('header').getByRole('button', { name: 'Open navigation sidebar' })).toBeFocused();
});
