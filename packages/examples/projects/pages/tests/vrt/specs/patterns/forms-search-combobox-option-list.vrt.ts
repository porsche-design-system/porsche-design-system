import { screenshotName } from '@porsche-design-system/testing';
import { expect, test } from '@porsche-design-system/testing/playwright';
import { getDevice, getExampleUrl, setupExamplePage } from '../../../helpers/index.ts';
import { testInitialStates, waitForStableState } from '../../helpers/index.ts';

/**
 * `src/patterns/forms/search-combobox-option-list` – the field on its own, and the same field with matching options open below it.
 */

const id = 'patterns-forms-search-combobox-option-list';
const url = getExampleUrl(id);

testInitialStates(id);

test('results open', async ({ page }) => {
  const device = getDevice();
  await setupExamplePage(page, url);

  const stuttgart = page.getByRole('option', { name: 'Stuttgart', exact: true });
  await page.locator('#dealer-search input').fill('stu');
  await expect(stuttgart).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(stuttgart).toHaveClass(/bg-frosted/);
  await waitForStableState(page);

  await expect(page).toHaveScreenshot(screenshotName({ subject: `${id}-results`, viewport: device }));
});
