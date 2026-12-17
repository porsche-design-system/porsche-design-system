import { viewportWidthL, viewportWidthM } from '@porsche-design-system/testing';
import { expect, test } from '@porsche-design-system/testing/playwright';
import {
  defaultViewportHeight,
  getDevice,
  getExampleUrl,
  getTriggerControl,
  setupExamplePage,
  waitForStablePosition,
} from '../../helpers/index.ts';

/**
 * `src/templates/admin-panel` – a canvas whose sidebars are controlled by the page and whose navigation follows its
 * layout, and a search dialog.
 */

const url = getExampleUrl('templates-admin-panel');

test('loads without reporting an error', async ({ page }) => {
  await setupExamplePage(page, url);

  // Templates share one site name; the part before it is what the page sets, and no page may ship without one.
  await expect(page).toHaveTitle(/^.+ \| Dummy Templates$/);
});

test('mirrors the settings sidebar onto its trigger', async ({ page }) => {
  await setupExamplePage(page, url);

  const settingsTrigger = getTriggerControl(page, 'settings-button');
  const canvas = page.locator('#admin-canvas');
  const isSidebarEndOpen = () =>
    canvas.evaluate((element: HTMLElement & { sidebarEndOpen?: boolean }) => element.sidebarEndOpen === true);

  await expect(settingsTrigger).toHaveAttribute('aria-expanded', 'false');

  await page.locator('#settings-button').click();

  await expect(settingsTrigger).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(isSidebarEndOpen).toBe(true);

  if (getDevice() === 'mobile') {
    // Below 1000px the open sidebar pushes the page aside and locks it, trigger included. A tap on what is left of the
    // dimmed page closes the sidebar.
    await page.mouse.click(20, 300);
  } else {
    await page.locator('#settings-button').click();
  }

  await expect(settingsTrigger).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(isSidebarEndOpen).toBe(false);
});

test('keeps the navigation in line with the layout of the canvas and the settings as they are', async ({ page }) => {
  // A flow about the width of the window sets it itself, so it is the same on both devices.
  await setupExamplePage(page, url, viewportWidthL);

  const canvas = page.locator('#admin-canvas');
  const main = canvas.locator('main');
  const settingsTrigger = getTriggerControl(page, 'settings-button');

  await expect(canvas).toHaveJSProperty('sidebarStartOpen', true);

  // `p-canvas` switches to its narrow layout below 1000px, where a navigation left open would lock the page.
  await page.setViewportSize({ width: viewportWidthM - 1, height: defaultViewportHeight });
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);
  await expect(main).not.toHaveAttribute('inert');

  await page.setViewportSize({ width: viewportWidthM, height: defaultViewportHeight });
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', true);

  // The settings were asked for, so they outlast the switch in both directions, with the focus that is in them.
  // Below 1000px the canvas locks the page behind them, as it does when they are opened there.
  await page.locator('#settings-button').click();
  await expect(canvas).toHaveJSProperty('sidebarEndOpen', true);
  // The sidebar takes the focus once the canvas has rendered it open, until then it is inert.
  await expect(canvas.locator('aside').last()).not.toHaveAttribute('inert');
  const schemeSelect = page.locator('#scheme-select button');
  await schemeSelect.focus();
  await expect(schemeSelect).toBeFocused();

  await page.setViewportSize({ width: viewportWidthM - 1, height: defaultViewportHeight });
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);
  await expect(canvas).toHaveJSProperty('sidebarEndOpen', true);
  await expect(settingsTrigger).toHaveAttribute('aria-expanded', 'true');
  await expect(main).toHaveAttribute('inert');
  await expect(schemeSelect).toBeFocused();

  await page.setViewportSize({ width: viewportWidthM, height: defaultViewportHeight });
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', true);
  await expect(canvas).toHaveJSProperty('sidebarEndOpen', true);
  await expect(main).not.toHaveAttribute('inert');
  await expect(schemeSelect).toBeFocused();

  // Escape still closes them below 1000px, through the event the page writes back.
  await page.setViewportSize({ width: viewportWidthM - 1, height: defaultViewportHeight });
  await expect(main).toHaveAttribute('inert');
  await page.keyboard.press('Escape');
  await expect(canvas).toHaveJSProperty('sidebarEndOpen', false);
  await expect(settingsTrigger).toHaveAttribute('aria-expanded', 'false');
  await expect(main).not.toHaveAttribute('inert');

  // A page loaded in the narrow layout starts without the navigation as well.
  await setupExamplePage(page, url);
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);
  await expect(main).not.toHaveAttribute('inert');
});

test('opens the search dialog from the toolbar', async ({ page }) => {
  await setupExamplePage(page, url);

  const searchDialog = page.locator('#search-dialog');
  await expect(searchDialog).toBeHidden();

  await page.locator('#search-button').click();

  await expect(searchDialog).toBeVisible();

  // `p-modal` moves focus into itself as it opens, and Escape only reaches it once that has happened – pressing too
  // early is a keystroke into the page behind, which under load is exactly what happens. The settled panel is the
  // `dialog` in its shadow root: the host is `display: contents` and has no box whose position could settle.
  await waitForStablePosition(page.locator('#search-dialog dialog'));
  await page.keyboard.press('Escape');

  await expect(searchDialog).toBeHidden();
});
