import { expect, test, waitForComponentsHydrated } from '@porsche-design-system/testing/playwright';
import { expectedConsoleByUrl } from '../../helpers/expectedConsole';
import { getInternalUrls } from '../helpers/sitemap';

const internalUrls = getInternalUrls();

/** The patterns and templates `WebsiteViewer` frames: static files copied into `public/examples/`, not routes. */
const isExampleUrl = (url: string): boolean => url.startsWith('/examples/');

/** A file rather than a page: one in `public/`, e.g. `/assets/compulsory-statement.txt`, or one the build writes. */
const isFileUrl = (url: string): boolean => /\.\w{2,4}$/.test(url);

test('should have no exponential increase in internal urls', () => {
  expect(internalUrls.filter((url) => !isExampleUrl(url)).length).toBeLessThanOrEqual(600);
});

// TODO: Add markdown anchor links check?
for (const [url, index] of internalUrls.map<[string, number]>((url, i) => [url, i])) {
  test.describe(url, () => {
    test.use({
      expectedConsole: async ({ expectedConsole }, use) =>
        use([...expectedConsole, ...(expectedConsoleByUrl[url] ?? [])]),
    });

    test(`should load without errors at (${index + 1}/${internalUrls.length}) "${url}"`, async ({ page }) => {
      const response = await page.goto(url);
      // static files, those in public/ and the ones the build writes, and the examples in public/examples
      if (isFileUrl(url) || isExampleUrl(url)) {
        expect(response?.status()).toBe(200);
        // Only the example pages render PDS components. Their media, e.g. a .webp, has none to wait for.
        if (isExampleUrl(url) && url.endsWith('.html')) {
          await waitForComponentsHydrated(page);
        }
      } else {
        if (url !== '/') {
          await expect(page.locator('#main-content > p-heading').first()).not.toHaveText('404');
        }
        await page.evaluate(() => (window as any).componentsReady());
      }
    });
  });
}
