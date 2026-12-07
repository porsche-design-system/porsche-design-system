import {
  schemes,
  screenshotName,
  viewportWidthL,
  viewportWidthM,
  viewportWidths,
  viewportWidthXL,
} from '@porsche-design-system/testing';
import { expect, test } from '@porsche-design-system/testing/playwright';
import { closeSidebars, resetAnimations, waitForImagesToBeLoaded } from '../helpers/helpers';

test.describe('markdown', async () => {
  schemes.forEach((scheme) => {
    test(`should have no visual regression for viewport ${viewportWidthM} and theme auto with prefers-color-scheme ${scheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({
        colorScheme: scheme,
      });
      await page.goto('/-/mdx');
      await page.setViewportSize({
        width: viewportWidthM,
        height: await page.evaluate(() => document.body.clientHeight),
      });
      await resetAnimations(page);
      await page.evaluate(() =>
        (window as unknown as Window & { componentsReady: () => Promise<number> }).componentsReady()
      );

      // Hide version switch and switch to latest release button to avoid VRT update when new versions are released
      await page.locator('p-select[name="versions"]').evaluate((el) => (el.style.display = 'none'));
      await page.getByText('Use Latest Release').evaluate((el) => (el.style.display = 'none'));
      const screenshot = await page.screenshot({ fullPage: true });
      expect(screenshot).toMatchSnapshot(screenshotName({ subject: 'markdown', viewport: viewportWidthM, scheme }));
    });
  });

  viewportWidths
    .filter((x) => x !== viewportWidthM)
    .forEach((viewportWidth) => {
      test(`should have no visual regression for viewport ${viewportWidth}`, async ({ page }) => {
        await page.goto('/-/mdx');
        await page.setViewportSize({
          width: viewportWidth,
          height: await page.evaluate(() => document.body.clientHeight),
        });
        await resetAnimations(page);
        await page.evaluate(() =>
          (window as unknown as Window & { componentsReady: () => Promise<number> }).componentsReady()
        );
        // Hide version switch and switch to latest release button to avoid VRT update when new versions are released
        await page.locator('p-select[name="versions"]').evaluate((el) => (el.style.display = 'none'));
        await page.getByText('Use Latest Release').evaluate((el) => (el.style.display = 'none'));
        await closeSidebars(page);

        const screenshot = await page.screenshot({ fullPage: true });
        expect(screenshot).toMatchSnapshot(screenshotName({ subject: 'markdown', viewport: viewportWidth }));
      });
    });
});
