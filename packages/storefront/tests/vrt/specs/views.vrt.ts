import {
  schemes,
  screenshotName,
  viewportWidth3XL,
  viewportWidth4XL,
  viewportWidthM,
  viewportWidths,
  viewportWidthXXL,
} from '@porsche-design-system/testing';
import { expect, test } from '@porsche-design-system/testing/playwright';
import { closeSidebars, resetAnimations } from '../helpers/helpers';

const urls = {
  home: '/',
  page: '/components/button/configurator',
} as const;

for (const [name, url] of Object.entries(urls)) {
  test.describe(name, async () => {
    schemes.forEach((scheme) => {
      test(`should have no visual regression for viewport ${viewportWidthM} and theme auto with prefers-color-scheme ${scheme}`, async ({
        page,
      }) => {
        await page.emulateMedia({
          colorScheme: scheme,
        });
        await page.goto(url);
        await resetAnimations(page);

        // Hide version switch and switch to latest release button to avoid VRT update when new versions are released
        await page.locator('p-select[name="versions"]').evaluate((el) => (el.style.display = 'none'));
        await page.getByText('Use Latest Release').evaluate((el) => (el.style.display = 'none'));

        // Modify video height if on the homepage
        if (url === '/') {
          await page.evaluate(() => {
            const video = document.querySelector('video');
            if (video) {
              (video as HTMLElement).style.height = '600px';
              // biome-ignore lint/style/noNonNullAssertion: ok
              video.parentElement!.style.height = '600px';
            }
          });

          // Remove version number from release banner, otherwise VRT will fail after releasing a new version
          const releaseText = page.getByText('Checkout the latest release ');
          releaseText.evaluate((el) => (el.innerHTML = 'Checkout the latest release '));
        }

        await page.evaluate(() =>
          (window as unknown as Window & { componentsReady: () => Promise<number> }).componentsReady()
        );
        await page.setViewportSize({
          width: viewportWidthM,
          height: await page.evaluate(() => document.body.clientHeight),
        });

        const screenshot = await page.screenshot({ fullPage: true });
        expect(screenshot).toMatchSnapshot(
          screenshotName({ subject: `views-${name}`, viewport: viewportWidthM, scheme })
        );
      });
    });

    (
      [
        ...viewportWidths.filter((x) => x !== viewportWidthM),
        viewportWidthXXL,
        viewportWidth3XL,
        viewportWidth4XL,
      ] as const
    ).forEach((viewportWidth) => {
      test(`should have no visual regression for viewport ${viewportWidth}`, async ({ page }) => {
        await page.goto(url);
        await resetAnimations(page);

        // Hide version switch and switch to latest release button to avoid VRT update when new versions are released
        await page.locator('p-select[name="versions"]').evaluate((el) => (el.style.display = 'none'));
        await page.getByText('Use Latest Release').evaluate((el) => (el.style.display = 'none'));

        // Modify video height if on the homepage
        if (url === '/') {
          await page.evaluate(() => {
            const video = document.querySelector('video');
            if (video) {
              (video as HTMLElement).style.height = '600px';
              // biome-ignore lint/style/noNonNullAssertion: ok
              video.parentElement!.style.height = '600px';
            }
          });

          // Remove version number from release banner, otherwise VRT will fail after releasing a new version
          const releaseText = page.getByText('Checkout the latest release ');
          releaseText.evaluate((el) => (el.innerHTML = 'Checkout the latest release '));
        }

        await page.evaluate(() =>
          (window as unknown as Window & { componentsReady: () => Promise<number> }).componentsReady()
        );
        await page.setViewportSize({
          width: viewportWidth,
          height: await page.evaluate(() => document.body.clientHeight),
        });

        await closeSidebars(page);

        const screenshot = await page.screenshot({ fullPage: true });
        expect(screenshot).toMatchSnapshot(screenshotName({ subject: `views-${name}`, viewport: viewportWidth }));
      });
    });
  });
}
