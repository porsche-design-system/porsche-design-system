import { schemes, screenshotName, viewportWidthXXL } from '@porsche-design-system/testing';
import { expect, harnessPageConsole, test } from '@porsche-design-system/testing/playwright';
import { setupScenario } from '../helpers';

// executed in Chrome only
test.describe('overview', () => {
  test.skip(({ browserName }) => browserName !== 'chromium');

  test.describe('components page', () => {
    test.use({
      expectedConsole: async ({ expectedConsole }, use) =>
        use([...expectedConsole, ...harnessPageConsole['overview-components']]),
    });

    test('components', async ({ page }) => {
      await setupScenario(page, '/overview-components', viewportWidthXXL);
      await page.mouse.click(0, 0);
      await expect(page.locator('#app')).toHaveScreenshot(
        screenshotName({ subject: 'overview-components', viewport: viewportWidthXXL })
      );
    });
  });

  test.describe('forms', () => {
    for (const scheme of schemes) {
      test(`color-scheme ${scheme}`, async ({ page }) => {
        await setupScenario(page, `/overview-forms?scheme=${scheme}`, viewportWidthXXL);
        await expect(page.locator('#app')).toHaveScreenshot(
          screenshotName({ subject: 'overview-forms', viewport: viewportWidthXXL, scheme })
        );
      });

      // TODO: it runs into a timeout because of select and multi-select, somehow forcePseudoState helper runs into an error with its selector
      test.fixme(`color-scheme "${scheme}" with ":focus" and/or ":focus-visible"`, async ({ page }) => {
        await setupScenario(page, `/overview-forms?scheme=${scheme}`, viewportWidthXXL, {
          forcePseudoState: 'focus',
        });
        await expect(page.locator('#app')).toHaveScreenshot(
          screenshotName({ subject: 'overview-forms', viewport: viewportWidthXXL, state: 'focus', scheme })
        );
      });

      test(`color-scheme "${scheme}" with ":hover"`, async ({ page }) => {
        await setupScenario(page, `/overview-forms?scheme=${scheme}`, viewportWidthXXL, {
          forcePseudoState: 'hover',
        });
        await expect(page.locator('#app')).toHaveScreenshot(
          screenshotName({ subject: 'overview-forms', viewport: viewportWidthXXL, state: 'hover', scheme })
        );
      });
    }
  });

  test('typescale', async ({ page }) => {
    await setupScenario(page, '/overview-typescale', viewportWidthXXL);
    await page.mouse.click(0, 0);
    await expect(page.locator('#app')).toHaveScreenshot(
      screenshotName({ subject: 'overview-typescale', viewport: viewportWidthXXL })
    );
  });
});
