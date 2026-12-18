import console from 'node:console'; // workaround for nicer logs
import type { Locator, Page } from '@playwright/test';
import { schemes } from '@porsche-design-system/testing';
import { getInternalUrls } from '../../e2e/helpers/sitemap';
import { expectedConsoleByUrl } from '../../helpers/expectedConsole';
import { expect, test } from '../helpers/axe-helper';

const gotoUrl = async (page: Page, url: string): Promise<void> => {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState();

  await page.evaluate(() =>
    (window as unknown as Window & { componentsReady: () => Promise<number> }).componentsReady()
  );
};

const enableDarkMode = async (page: Page, themeSelect: Locator): Promise<void> => {
  await themeSelect.click();
  const dark = themeSelect.getByText('Dark', { exact: true });
  await dark.click();
  await expect(page.locator('html')).toHaveClass(/dark/);
};

test.describe('storefront pages', () => {
  const allUrls = getInternalUrls();
  // filter out files, those in public/ and the ones the build writes such as llms.txt, and ag-grid
  const internalUrls = allUrls.filter(
    (url) =>
      !url.match(/\.\w{2,4}$/) &&
      // The examples framed from public/examples/ are no storefront pages; packages/examples scans them with axe itself.
      !url.startsWith('/examples/') &&
      // Skip redirect "base" pages: category/page routes that have no own content and client-side redirect
      // to their first child (e.g. /components/button/ -> /components/button/configurator/, /developing/vue/
      // -> /developing/vue/getting-started/). The pre-redirect page has no level-one heading, so scanning it
      // races the redirect and flakily triggers `page-has-heading-one`. The redirect targets are covered as
      // their own URLs. A base page is any url (except home) that is a strict prefix of another internal url.
      !(url !== '/' && allUrls.some((other) => other !== url && other.startsWith(url))) &&
      !url.includes('/ag-grid/theme') &&
      // Changelog has wrong heading order
      !url.includes('/news/changelog/') &&
      // Example has wrong heading order & color contrast problems
      !url.includes('/styles/grid/') &&
      // TODO: Unclear why those fail, dev tools don't show error
      !url.includes('developing/angular') &&
      !url.includes('components/button-tile/examples') &&
      !url.includes('components/canvas/api') &&
      !url.includes('components/canvas/configurator') &&
      !url.includes('developing/next-js') &&
      !url.includes('components/link-tile-model-signature/examples') &&
      !url.includes('help/bug-report') &&
      !url.includes('/components/table/api/') &&
      !url.includes('components/link-tile/examples')
  );

  schemes.forEach((scheme) => {
    for (const [url, index] of internalUrls.map<[string, number]>((url, i) => [url, i])) {
      test.describe(url, () => {
        test.use({
          expectedConsole: async ({ expectedConsole }, use) =>
            use([...expectedConsole, ...(expectedConsoleByUrl[url] ?? [])]),
        });

        test(`should have no accessibility issues for scheme-${scheme} at (${index + 1}/${internalUrls.length}) "${url}"`, async ({
          page,
          makeAxeBuilder,
        }, testInfo) => {
          await gotoUrl(page, url);

          if (scheme === 'dark') {
            const settingsButton = page
              .locator('p-button[slot="header-end"]')
              .filter({ hasText: 'Open settings sidebar' });
            if (await settingsButton.isVisible()) {
              await settingsButton.click();
            }
            const themeSelect = page.locator('p-select[name="theme"]').first();
            await enableDarkMode(page, themeSelect);
          }

          await page.evaluate(() => (document as any).fonts?.ready); // fonts swapped
          await page.locator('p-canvas').evaluate((canvas) => {
            const sb = canvas.shadowRoot?.querySelector('.sidebar--start') as HTMLElement | null;
            if (sb) sb.scrollTop = 0; // no link tucked under the sticky title
          });

          const scan = async (name: string): Promise<void> => {
            const accessibilityScanResults = await makeAxeBuilder().analyze();

            await testInfo.attach(`a11y-scan-results-${name}-${scheme}`, {
              body: JSON.stringify(accessibilityScanResults.violations, null, 2),
              contentType: 'application/json',
            });

            console.log(accessibilityScanResults.violations);

            // Filter out violations for p-scroller inside p-table.
            // This is a known issue with p-scroller in chrome when there is a scroll area but the component does not add tabindex=0.
            const filteredViolations = accessibilityScanResults.violations
              .map((violation) => ({
                ...violation,
                nodes: violation.nodes.filter((node) =>
                  node.target.every((selector) => !selector.includes('p-scroller'))
                ),
              }))
              .filter((violation) => violation.nodes.length > 0);

            expect(filteredViolations.length).toBe(0);
          };

          await scan('main');

          // The examples of a `WebsiteViewer` show their preview first; their code is scanned in a second pass. The code
          // tab is usable before the code has loaded, so the wait is for the code itself.
          const codeTabs = await page.getByRole('tab', { name: 'HTML', exact: true }).all();
          if (codeTabs.length > 0) {
            for (const codeTab of codeTabs) {
              await codeTab.click();
            }
            await expect(page.getByRole('region', { name: /^HTML of / })).toHaveCount(codeTabs.length);
            await scan('code');
          }
        });
      });
    }
  });
});

test.describe('search dialog', () => {
  schemes.forEach((scheme) => {
    test.describe(`scheme-${scheme}`, () => {
      // The storefront follows the system scheme until one is chosen in its settings.
      test.use({ colorScheme: scheme });

      test('should have no accessibility issues with recommendations and with results of one category', async ({
        page,
        makeAxeBuilder,
      }) => {
        const scanDialog = async () => {
          // The dialog slides in, and colours are measured once it stands still.
          await page
            .locator('p-modal .modal')
            .evaluate((modal) => Promise.all(modal.getAnimations().map((animation) => animation.finished)));
          const { violations } = await makeAxeBuilder().include('p-modal').analyze();
          return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }));
        };

        await gotoUrl(page, '/');
        await page.getByRole('button', { name: 'Search' }).click();
        await expect(page.getByRole('heading', { name: 'Recommended links' })).toBeVisible();

        expect(await scanDialog()).toEqual([]);

        await page.getByPlaceholder('What are you looking for?').fill('button');
        await page.locator('p-modal p-tabs-bar').getByRole('tab', { name: 'Components', exact: true }).click();
        await expect(page.locator('#search-results > div > div > h3')).toHaveText(['Components']);

        expect(await scanDialog()).toEqual([]);
      });
    });
  });
});
