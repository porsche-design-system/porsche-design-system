import { schemes, screenshotName, viewportWidthM } from '@porsche-design-system/testing';
import { expect, test } from '@porsche-design-system/testing/playwright';
import { setupScenario } from '../helpers';

const component = 'ag-grid';

const variants = [
  { name: 'community', page: 'ag-grid-example-community' },
  { name: 'compact-community', page: 'ag-grid-example-compact-community' },
  { name: 'enterprise', page: 'ag-grid-example-enterprise' },
  { name: 'compact-enterprise', page: 'ag-grid-example-compact-enterprise' },
];

// executed in Chrome only
test.describe(component, () => {
  test.skip(({ browserName }) => browserName !== 'chromium');

  for (const { name, page: examplePage } of variants) {
    test.describe(() => {
      if (name.endsWith('enterprise')) {
        // AG Grid Enterprise logs a license error for every grid, each line framed by asterisks
        test.use({
          expectedConsole: async ({ expectedConsole }, use) => use([...expectedConsole, /^\*.*\* http/]),
        });
      }

      for (const scheme of schemes) {
        test(`should have no visual regression for ag-grid ${name} with color-scheme "${scheme}"`, async ({ page }) => {
          await setupScenario(page, `/${examplePage}?scheme=${scheme}`, viewportWidthM);
          await expect(page.locator('#app')).toHaveScreenshot(
            screenshotName({ subject: `${component}-${name}`, viewport: viewportWidthM, scheme })
          );
        });
      }
    });
  }
});
