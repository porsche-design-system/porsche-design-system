import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@porsche-design-system/testing/playwright';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => (window as any).componentsReady());
});

const getOpenSearchButton = (page: Page) => page.getByRole('button', { name: 'Search' });
const getSearchModal = (page: Page) => page.getByRole('dialog', { name: 'Search' });
const getSearchInput = (page: Page) => page.getByPlaceholder('What are you looking for?');
const getSearchPages = (page: Page) => page.locator('.search-page');
const getRecommendationsHeading = (page: Page) => page.getByRole('heading', { name: 'Recommended links' });
const getActiveLink = (page: Page) => page.locator('p-modal a[data-active]');
const getResultLinks = (page: Page) => page.locator('p-modal .search-page a');
const getKeyHints = (page: Page) => page.locator('p-modal .search-hints');
const getEdges = (locator: Locator) =>
  locator.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });

const openSearchModal = async (page: Page) => {
  const button = getOpenSearchButton(page);
  const modal = getSearchModal(page);
  const input = getSearchInput(page);

  await button.click();
  await expect(modal).toBeVisible();
  await expect(input).toBeVisible();
  await expect(input).toBeFocused();
};

const searchFor = async (page: Page, query: string) => {
  await openSearchModal(page);
  await getSearchInput(page).fill(query);
  await expect(getSearchPages(page).first()).toBeVisible();
};

test.describe('search', () => {
  test('should not display search modal initially', async ({ page }) => {
    const modal = getSearchModal(page);
    await expect(modal).toBeHidden();
  });

  test('should display search modal after clicking on search icon', async ({ page }) => {
    await openSearchModal(page);
  });

  test('should display recommendations and no results initially', async ({ page }) => {
    await openSearchModal(page);
    await expect(getSearchPages(page)).toHaveCount(0);
    await expect(getRecommendationsHeading(page)).toBeVisible();
  });

  test('should list the page Button with its tabs after typing "button"', async ({ page }) => {
    await openSearchModal(page);
    await getSearchInput(page).fill('button');

    const firstPage = getSearchPages(page).first();
    await expect(firstPage.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute(
      'href',
      /\/components\/button\/$/
    );
    await expect(firstPage.locator('.search-tab').first()).toBeVisible();
    // The results are slotted into p-modal, so the dialog in its shadow root does not contain them.
    await expect(page.locator('p-modal').getByRole('heading', { name: 'Components', exact: true })).toBeVisible();
    await expect(page.getByText(/^\d+ results for button$/)).toBeVisible();
  });

  test('should list the page Button before Button Pure after typing "Button API"', async ({ page }) => {
    await openSearchModal(page);
    await getSearchInput(page).fill('Button API');

    const pageTitles = page
      .locator('p-modal p-heading', { hasText: /^\s*Components\s*$/ })
      .locator('xpath=following-sibling::ol[1]/li/a/p[1]');
    await expect(pageTitles.nth(0)).toHaveText('Button');
    await expect(pageTitles.nth(1)).toHaveText('Button Pure');
  });

  test('should show matched words in mark', async ({ page }) => {
    await openSearchModal(page);
    await getSearchInput(page).fill('accordion examples');

    await expect(page.locator('.search-section mark').first()).toBeVisible();
  });

  test('should close the dialog and open the page after clicking on a result', async ({ page }) => {
    await openSearchModal(page);
    await getSearchInput(page).fill('button');

    await page.locator('.search-tab').first().getByRole('link').first().click();
    await expect(getSearchModal(page)).toBeHidden();
    await expect(page).toHaveURL(/\/components\/button\//);
  });

  test('should keep results after navigation and reopening of search modal', async ({ page }) => {
    await openSearchModal(page);
    await getSearchInput(page).fill('button');
    const modal = getSearchModal(page);

    await expect(getSearchPages(page).first()).toBeVisible();
    const pageCount = await getSearchPages(page).count();
    await getSearchPages(page).first().getByRole('link').first().click();
    await expect(modal).toBeHidden();

    await openSearchModal(page);
    await expect(getSearchPages(page)).toHaveCount(pageCount);
  });

  test('should remove results after clearing the search', async ({ page }) => {
    await openSearchModal(page);
    const input = getSearchInput(page);
    await input.fill('button');
    await expect(getSearchPages(page).first()).toBeVisible();

    await input.fill('');

    await expect(getSearchPages(page)).toHaveCount(0);
  });

  test('should treat spaces as no query', async ({ page }) => {
    await openSearchModal(page);
    const input = getSearchInput(page);
    await input.fill('button');
    await expect(getSearchPages(page).first()).toBeVisible();

    await input.fill('   ');

    await expect(getRecommendationsHeading(page)).toBeVisible();
    await expect(getSearchPages(page)).toHaveCount(0);
  });

  test('should show "No results" for an unknown word', async ({ page }) => {
    await openSearchModal(page);
    await getSearchInput(page).fill('zzqqxxyy');

    await expect(page.getByText('No results for “zzqqxxyy”')).toBeVisible();
  });

  test('should show page text that looks like markup as text', async ({ page }) => {
    await openSearchModal(page);
    await getSearchInput(page).fill('p-button');

    await expect(page.locator('.search-section').first()).toBeVisible();
    await expect(page.locator('.search-section :is(p-button, script, template)')).toHaveCount(0);
  });

  test.describe('keys', () => {
    test('should keep the dialog and its results after Enter without a highlight', async ({ page }) => {
      await searchFor(page, 'button');
      const input = getSearchInput(page);

      await input.press('Enter');
      // A reload would close the dialog, so a second search only succeeds without one.
      await input.pressSequentially(' api');

      await expect(page.getByText(/^\d+ results for button api$/)).toBeVisible();
      await expect(page).not.toHaveURL(/search-input/);
    });

    test('should keep the input and the key hints in view while the results scroll', async ({ page }) => {
      await searchFor(page, 'button');

      await getSearchPages(page).last().scrollIntoViewIfNeeded();

      await expect(getSearchInput(page)).toBeInViewport();
      await expect(getKeyHints(page)).toBeInViewport();
      await expect(getKeyHints(page)).toHaveText(/^↑↓\s*navigate\s*↵\s*select$/);
    });

    test('should move the highlight with the arrow keys and keep the focus in the input', async ({ page }) => {
      await searchFor(page, 'button');
      const input = getSearchInput(page);
      const links = getResultLinks(page);

      await input.press('ArrowDown');
      await expect(links.nth(0)).toHaveAttribute('data-active');
      await expect(getActiveLink(page)).toHaveCount(1);
      await expect(input).toBeFocused();

      await input.press('ArrowDown');
      await expect(links.nth(1)).toHaveAttribute('data-active');
      await expect(getActiveLink(page)).toHaveCount(1);
      await expect(input).toBeFocused();

      await input.press('ArrowUp');
      await expect(links.nth(0)).toHaveAttribute('data-active');
      await expect(getActiveLink(page)).toHaveCount(1);

      await input.press('ArrowUp');
      await expect(getActiveLink(page)).toHaveCount(0);
      await expect(input).toBeFocused();
    });

    test('should open the highlighted row on Enter', async ({ page }) => {
      await searchFor(page, 'button');
      const input = getSearchInput(page);

      await input.press('ArrowDown');
      await input.press('ArrowDown');
      await input.press('ArrowDown');
      await expect(getResultLinks(page).nth(2)).toHaveAttribute('data-active');
      const href = await getResultLinks(page)
        .nth(2)
        .evaluate((link: HTMLAnchorElement) => link.href);
      // A section's address is shared by no other row, a page's address redirects to its first tab.
      expect(href).toContain('#');
      await input.press('Enter');

      await expect(getSearchModal(page)).toBeHidden();
      await expect(page).toHaveURL(href);
    });

    test('should not open a row of the previous query on Enter', async ({ page }) => {
      await searchFor(page, 'button');
      const input = getSearchInput(page);
      const url = page.url();

      await input.press('ArrowDown');
      await expect(getActiveLink(page)).toHaveCount(1);
      // Enter comes before the delayed search for the new text has started.
      await input.pressSequentially('s');
      await input.press('Enter');

      await expect(page.getByText(/^\d+ results? for buttons$/)).toBeVisible();
      await expect(page).toHaveURL(url);
    });

    test('should remove the highlight when the query changes', async ({ page }) => {
      await searchFor(page, 'button');
      const input = getSearchInput(page);

      await input.press('ArrowDown');
      await expect(getActiveLink(page)).toHaveCount(1);
      await input.pressSequentially(' api');

      await expect(page.getByText(/^\d+ results for button api$/)).toBeVisible();
      await expect(getActiveLink(page)).toHaveCount(0);
    });

    test('should not highlight a row after the dialog was closed and opened again', async ({ page }) => {
      await searchFor(page, 'button');

      await getSearchInput(page).press('ArrowDown');
      await expect(getActiveLink(page)).toHaveCount(1);
      // Escape would clear the filled input first, and with it the results.
      await page.getByRole('button', { name: 'Dismiss modal' }).click();
      await expect(getSearchModal(page)).toBeHidden();
      await openSearchModal(page);

      await expect(getSearchPages(page).first()).toBeVisible();
      await expect(getActiveLink(page)).toHaveCount(0);
    });

    test('should keep a highlighted row between the input and the key hints', async ({ page }) => {
      await searchFor(page, 'button');
      const input = getSearchInput(page);

      for (let i = 0; i < 25; i++) {
        await input.press('ArrowDown');
      }
      await expect(getResultLinks(page).nth(24)).toHaveAttribute('data-active');

      const row = await getEdges(getActiveLink(page));
      const field = await getEdges(input);
      const hints = await getEdges(getKeyHints(page));
      expect(row.top).toBeGreaterThanOrEqual(field.bottom);
      expect(row.bottom).toBeLessThanOrEqual(hints.top);
    });

    test('should highlight a recommended link with an empty input', async ({ page }) => {
      await openSearchModal(page);

      await getSearchInput(page).press('ArrowDown');

      // The home page has a link of the same name.
      await expect(page.locator('p-modal').getByRole('link', { name: 'Start Coding' })).toHaveAttribute('data-active');
    });

    test('should ignore the arrow keys and Enter without a result', async ({ page }) => {
      await openSearchModal(page);
      const input = getSearchInput(page);
      await input.fill('zzqqxxyy');
      await expect(page.getByText('No results for “zzqqxxyy”')).toBeVisible();

      await input.press('ArrowDown');
      await expect(getActiveLink(page)).toHaveCount(0);
      await input.press('Enter');
      // A reload would close the dialog, so a second search only succeeds without one.
      await input.fill('button');

      await expect(getSearchPages(page).first()).toBeVisible();
      await expect(page).not.toHaveURL(/search-input/);
    });

    test.describe('with forced colors', () => {
      test.use({ forcedColors: 'active' });

      test('should outline the highlighted row', async ({ page }) => {
        await searchFor(page, 'button');

        await getSearchInput(page).press('ArrowDown');

        await expect(getActiveLink(page)).toHaveCSS('outline-style', 'solid');
      });

      test('should outline the highlighted recommended link', async ({ page }) => {
        await openSearchModal(page);

        await getSearchInput(page).press('ArrowDown');

        await expect(getActiveLink(page)).toHaveCSS('outline-style', 'solid');
      });
    });

    test.describe('in a low window', () => {
      test.use({ viewport: { width: 320, height: 256 } });

      test('should keep a highlighted row fully visible', async ({ page }) => {
        await searchFor(page, 'button');
        const input = getSearchInput(page);

        for (let i = 0; i < 5; i++) {
          await input.press('ArrowDown');
        }

        await expect(getActiveLink(page)).toBeInViewport({ ratio: 1 });
      });
    });
  });

  test.describe('without index', () => {
    test.use({
      expectedConsole: [/Failed to load resource: net::ERR_FAILED .*\/pagefind\/pagefind\.js(\?retry=\d+)?$/],
    });

    test('should say the index is not available and recover', async ({ page }) => {
      // A retry loads the file with a query string, so the pattern must match it too.
      await page.route('**/pagefind/pagefind.js*', (route) => route.abort());
      await openSearchModal(page);
      const input = getSearchInput(page);
      await input.fill('button');

      await expect(page.getByText('The search index is not available.')).toBeVisible();

      await page.unroute('**/pagefind/pagefind.js*');
      await input.fill('accordion');

      await expect(getSearchPages(page).first()).toBeVisible();
    });
  });
});
