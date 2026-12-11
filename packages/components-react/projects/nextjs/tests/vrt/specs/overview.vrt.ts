import { screenshotName, viewportWidthXXL } from '@porsche-design-system/testing';
import { expect, test } from '@porsche-design-system/testing/playwright';

test.describe('overview', async () => {
  test('components', async ({ page }) => {
    await page.goto('/overview-components');
    await page.waitForLoadState('load');
    await page.setViewportSize({
      width: viewportWidthXXL,
      height: await page.evaluate(() => document.body.clientHeight),
    });
    await page.mouse.click(0, 0); // click top left corner of the page to remove autofocus
    await expect(page.locator('#app')).toHaveScreenshot(
      screenshotName({ subject: 'overview-components', viewport: viewportWidthXXL })
    );
  });
});
