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
