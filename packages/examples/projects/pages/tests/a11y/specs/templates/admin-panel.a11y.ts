import { schemes } from '@porsche-design-system/testing';
import { waitForComponentsHydrated } from '@porsche-design-system/testing/playwright';
import { getDevice, getExampleUrl, setupExamplePage, waitForStablePosition } from '../../../helpers/index.ts';
import { expect, expectNoViolations, test, testInitialStates } from '../../helpers/index.ts';

/**
 * `src/templates/admin-panel` – an application canvas, scanned with its settings sidebar and its search dialog open.
 */

const id = 'templates-admin-panel';
const url = getExampleUrl(id);

testInitialStates(id);

for (const scheme of schemes) {
  test(`settings sidebar open with color-scheme ${scheme}`, async ({ page, makeAxeBuilder }, testInfo) => {
    await setupExamplePage(page, url, { prefersColorScheme: scheme });

    await page.locator('#settings-button').click();
    await expect(page.locator('#settings-button button')).toHaveAttribute('aria-expanded', 'true');
    await expect
      .poll(() =>
        page
          .locator('#admin-canvas')
          .evaluate((element: HTMLElement & { sidebarEndOpen?: boolean }) => element.sidebarEndOpen === true)
      )
      .toBe(true);
    await waitForComponentsHydrated(page);

    // Below 1000px the open sidebar locks the page behind it: `p-canvas` makes its banner, main and contentinfo inert,
    // like the page behind a modal dialog. `landmark-one-main` and `page-has-heading-one` are best-practice rules about
    // the page as a whole and do not know that state.
    const disabledRules = getDevice() === 'mobile' ? ['landmark-one-main', 'page-has-heading-one'] : [];

    await expectNoViolations(makeAxeBuilder().disableRules(disabledRules), testInfo, `${id}--settings-open--${scheme}`);
  });

  test(`search dialog open with color-scheme ${scheme}`, async ({ page, makeAxeBuilder }, testInfo) => {
    await setupExamplePage(page, url, { prefersColorScheme: scheme });

    await page.locator('#search-button').click();
    await expect(page.locator('#search-dialog')).toBeVisible();
    // The panel of `p-modal` is the `dialog` in its shadow root – the host is `display: contents` and has no box.
    await waitForStablePosition(page.locator('#search-dialog dialog'));
    await waitForComponentsHydrated(page);

    await expectNoViolations(makeAxeBuilder(), testInfo, `${id}--search-open--${scheme}`);
  });
}
