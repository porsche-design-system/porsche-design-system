import type { Page } from '@playwright/test';
import { schemes, screenshotName } from '@porsche-design-system/testing';
import { expect, test, waitForComponentsHydrated } from '@porsche-design-system/testing/playwright';
import {
  getDevice,
  getExampleUrl,
  launchPageWithFontSize200,
  setupExamplePage,
  waitForStableLayout,
} from '../../helpers/index.ts';

/**
 * The captures every example gets, whatever it demonstrates.
 *
 * Both VRT projects capture the page as it loads, each on the device it emulates: `vrt-desktop-chrome` on Desktop
 * Chrome and `vrt-mobile-safari` on an iPhone. Everything else is chromium only – the 200% font size is a preference
 * of a chromium profile, forcing colors goes through CDP, and the responsive layout is already covered by the two
 * devices.
 *
 * The states a page reaches through interaction are written out in its own spec, next to this call.
 */

export type InitialStatesOptions = {
  /** Why this page has no 200% font size capture – leave it out unless the page genuinely cannot settle there. */
  skipFontSize200?: string;
  /** Why this page has no High Contrast Mode captures – leave it out unless the page genuinely cannot fit the viewport. */
  skipHcm?: string;
};

// The 200% profile needs a context of its own. Handing it over as `context` keeps request routing and the console guard on it.
const testWithFontSize200 = test.extend({
  context: async ({ playwright }, use, testInfo) => {
    const { page, close } = await launchPageWithFontSize200(playwright, testInfo);
    await use(page.context());
    await close();
  },
});

/**
 * Grows the viewport to the height of the page, so a full page capture stays inside it.
 *
 * Chromium paints a page without forced colors once a capture reaches beyond the viewport: the media query still
 * matches, but the system colors are gone from the pixels. A section sized in viewport units grows with the viewport,
 * so the page is measured again until it fits.
 */
const fitViewportToPage = async (page: Page): Promise<void> => {
  for (let step = 0; step < 50; step++) {
    const { width, height, viewportHeight } = await page.evaluate(() => ({
      width: window.innerWidth,
      height: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
    }));
    if (height <= viewportHeight) {
      return;
    }
    await page.setViewportSize({ width, height });
    await waitForStableLayout(page);
  }
  throw new Error(
    '[examples] the page does not fit into the viewport – a section of it is at least as tall as the viewport'
  );
};

/**
 * Hides the date WebKit renders into an empty date field.
 *
 * WebKit shows the current date in an `<input>` of type `date`, `datetime-local` or `month` that has no value. It takes
 * that date from the system, not from a clock a test can mock, so a capture of such a field only matches on the day it
 * was taken. The text is made transparent rather than replaced by a value: the capture keeps showing the field in the
 * state the page left it in, empty and with its error once it has been validated. Chromium renders the format there
 * (`mm/dd/yyyy`), which is the same every day.
 *
 * It has to run right before a capture, because a field may have been filled or cleared since the page was set up.
 */
const hideDateOfEmptyDateInputs = async (page: Page): Promise<void> => {
  if (page.context().browser()?.browserType().name() !== 'webkit') {
    return;
  }

  await page
    .locator('input[type="date"], input[type="datetime-local"], input[type="month"]')
    .evaluateAll((inputs: HTMLInputElement[]) => {
      for (const input of inputs) {
        if (input.value) {
          input.style.removeProperty('color');
        } else {
          input.style.setProperty('color', 'transparent');
        }
      }
    });
};

export const testInitialStates = (id: string, { skipFontSize200, skipHcm }: InitialStatesOptions = {}): void => {
  const url = getExampleUrl(id);

  // executed in Chrome + Safari
  test('initial state', async ({ page }) => {
    const device = getDevice();
    await setupExamplePage(page, url);
    await hideDateOfEmptyDateInputs(page);
    await expect(page).toHaveScreenshot(screenshotName({ subject: id, viewport: device }), { fullPage: true });
  });

  // executed in Chrome only
  test.describe(() => {
    test.skip(({ browserName }) => browserName !== 'chromium');

    test('prefers-color-scheme dark', async ({ page }) => {
      const device = getDevice();
      await setupExamplePage(page, url, { prefersColorScheme: 'dark' });
      await expect(page).toHaveScreenshot(screenshotName({ subject: id, viewport: device, scheme: 'dark' }), {
        fullPage: true,
      });
    });

    test.describe(() => {
      test.skip(!!skipHcm, skipHcm);

      for (const scheme of schemes) {
        test(`hcm ${scheme}`, async ({ page }) => {
          const device = getDevice();
          await setupExamplePage(page, url, { forcedColorsEnabled: true, prefersColorScheme: scheme });
          await fitViewportToPage(page);
          await expect(page).toHaveScreenshot(screenshotName({ subject: id, viewport: device, mode: 'hcm', scheme }), {
            fullPage: true,
          });
        });
      }
    });

    test.describe(() => {
      // skipped here and not in the test, so a skipped page launches no browser
      test.skip(!!skipFontSize200, skipFontSize200);

      testWithFontSize200('font-size 200%', async ({ page }) => {
        const device = getDevice();
        await setupExamplePage(page, url);
        // The full chromium the font size needs does not antialias text the same in every run – a few hundred pixels
        // at most, where a layout that breaks at 200% changes thousands.
        await expect(page).toHaveScreenshot(screenshotName({ subject: id, viewport: device, fontScale: 'fs200' }), {
          fullPage: true,
          maxDiffPixels: 200,
        });
      });
    });

    test('rtl (right-to-left)', async ({ page }) => {
      const device = getDevice();
      await setupExamplePage(page, url, { rtl: true });
      await expect(page).toHaveScreenshot(screenshotName({ subject: id, viewport: device, direction: 'rtl' }), {
        fullPage: true,
      });
    });
  });
};

/**
 * Brings a page into a state a screenshot may be taken in **after** a test interacted with it.
 *
 * What opened has to have upgraded and laid out like the initial page did in `setupExamplePage()`. The pointer is
 * parked in the corner, since it stays wherever the last click landed – and a hover style on the trigger that opened
 * a state is not part of that state. The date WebKit renders into an empty date field is hidden, since it is the date
 * of the run.
 */
export const waitForStableState = async (page: Page): Promise<void> => {
  await page.mouse.move(0, 0);
  await waitForComponentsHydrated(page);
  await waitForStableLayout(page);
  await hideDateOfEmptyDateInputs(page);
};
