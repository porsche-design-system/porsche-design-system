import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@porsche-design-system/testing/playwright';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => (window as any).componentsReady());
});

// Every row links its title by an id SearchResults writes, `search-result-<category>-<page>` then `-tab-<n>` and `-section-<n>`.
const ROW = 'a[aria-labelledby^="search-result-"]';
const PAGE_ROW = `${ROW}:not([aria-labelledby*="-tab-"], [aria-labelledby*="-section-"])`;
const TAB_ROW = `${ROW}[aria-labelledby*="-tab-"]:not([aria-labelledby*="-section-"])`;
const SECTION_ROW = `${ROW}[aria-labelledby*="-section-"]`;

const getOpenSearchButton = (page: Page) => page.getByRole('button', { name: 'Search' });
// The label is slotted into p-button, so the text sits on the host and not in the button of its shadow root.
const getOpenSearchButtonHost = (page: Page) => page.locator('p-button', { has: getOpenSearchButton(page) });
const getSearchModal = (page: Page) => page.getByRole('dialog', { name: 'Search' });
const getSearchInput = (page: Page) => page.getByPlaceholder('What are you looking for?');
const getResultsArea = (page: Page) => page.locator('#search-results');
const getRows = (page: Page) => getResultsArea(page).locator(ROW);
const getPageRows = (page: Page) => getResultsArea(page).locator(PAGE_ROW);
const getTabRows = (page: Page) => getResultsArea(page).locator(TAB_ROW);
const getSectionRows = (page: Page) => getResultsArea(page).locator(SECTION_ROW);
const getPageRow = (page: Page, name: string) => getPageRows(page).and(page.getByRole('link', { name, exact: true }));
const getSectionRow = (page: Page, name: string) =>
  getSectionRows(page).and(page.getByRole('link', { name, exact: true }));
// A category is its heading followed by the list of its pages.
const getCategoryPageRows = (page: Page, category: string) =>
  getResultsArea(page)
    .locator(':scope > div > div')
    .filter({ has: page.locator(':scope > p-heading', { hasText: new RegExp(`^\\s*${category}\\s*$`) }) })
    .locator(PAGE_ROW);
const getRecommendationsHeading = (page: Page) => page.getByRole('heading', { name: 'Recommended links' });
const getCount = (page: Page) => page.locator('p-modal p').filter({ hasText: /^\d+ results?$/ });
const getFilter = (page: Page) => page.getByRole('tablist', { name: 'Filter by category' });
// The tablist sits in the shadow root of p-tabs-bar and the tabs are slotted, so they are found through the host.
const getFilterHost = (page: Page) => page.locator('p-modal p-tabs-bar');
const getFilterTab = (page: Page, name: string) => getFilterHost(page).getByRole('tab', { name, exact: true });
const getSelectedFilterTabs = (page: Page) => getFilterHost(page).getByRole('tab', { selected: true });
// The heading text is slotted, so the host carries it and not the h3 in its shadow root.
const getCategoryHeadings = (page: Page) => page.locator('p-modal p-heading', { has: page.locator('h3') });
const getEdges = (locator: Locator) =>
  locator.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });
const getRight = (locator: Locator) => locator.evaluate((element) => element.getBoundingClientRect().right);
// The text shows only for a moment, so an observer records every time its hidden attribute is removed.
const watchSearchingText = (page: Page) =>
  page.evaluate(() => {
    const span = [...document.querySelectorAll('p-modal span')].find((el) => el.textContent === 'Searching…');
    const win = window as Window & { wasSearchingShown?: boolean };
    win.wasSearchingShown = false;
    if (!span) throw new Error('The dialog has no Searching… text');
    new MutationObserver((records) => {
      if (records.some((record) => record.oldValue !== null)) win.wasSearchingShown = true;
    }).observe(span, { attributeFilter: ['hidden'], attributeOldValue: true });
  });
const wasSearchingTextShown = (page: Page) =>
  page.evaluate(() => (window as Window & { wasSearchingShown?: boolean }).wasSearchingShown);
// The rows are blocked only for a moment, so an observer records every time the results area is blocked.
const watchBlockedResults = (page: Page) =>
  page.evaluate(() => {
    const area = document.querySelector('#search-results');
    const win = window as Window & { wereResultsBlocked?: boolean };
    win.wereResultsBlocked = false;
    if (!area) throw new Error('The dialog has no results area');
    new MutationObserver(() => {
      if (area.hasAttribute('inert') && area.getAttribute('aria-busy') === 'true') win.wereResultsBlocked = true;
    }).observe(area, { attributeFilter: ['inert', 'aria-busy'] });
  });
const wereResultsBlocked = (page: Page) =>
  page.evaluate(() => (window as Window & { wereResultsBlocked?: boolean }).wereResultsBlocked);
// Checks every frame before it is painted, so results shown for a single frame are recorded too.
const watchResultsInOpenModal = (page: Page) =>
  page.evaluate((row) => {
    const win = window as Window & { wereResultsShown?: boolean };
    win.wereResultsShown = false;
    const check = () => {
      const modal = document.querySelector('p-modal') as HTMLElement & { open: boolean };
      if (modal.open && modal.querySelector(row)) win.wereResultsShown = true;
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  }, ROW);
const wereResultsShownInOpenModal = (page: Page) =>
  page.evaluate(() => (window as Window & { wereResultsShown?: boolean }).wereResultsShown);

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
  await expect(getRows(page).first()).toBeVisible();
};

// The count keeps its number while the next search runs, so the busy results area marks the end of a search.
const waitForNextSearch = async (page: Page) => {
  await expect(getResultsArea(page)).toHaveAttribute('aria-busy', 'true');
  await expect(getResultsArea(page)).toHaveAttribute('aria-busy', 'false');
};

const expectClearedAfterClose = async (page: Page, close: (page: Page) => Promise<void>) => {
  await searchFor(page, 'button');
  await getFilterTab(page, 'Components').click();
  await expect(getCategoryHeadings(page)).toHaveText(['Components']);

  await close(page);
  await expect(getSearchModal(page)).toBeHidden();
  // The content stays until the dialog opens again, so the fading dialog does not change.
  await expect(getSearchInput(page)).toHaveValue('button');
  await expect(getCategoryHeadings(page)).toHaveText(['Components']);
  await watchResultsInOpenModal(page);
  await openSearchModal(page);

  await expect(getSearchInput(page)).toHaveValue('');
  await expect(getRecommendationsHeading(page)).toBeVisible();
  await expect(getRows(page)).toHaveCount(0);
  await expect(getFilter(page)).toHaveCount(0);
  expect(await wereResultsShownInOpenModal(page)).toBe(false);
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
    await expect(getRows(page)).toHaveCount(0);
    await expect(getRecommendationsHeading(page)).toBeVisible();
  });

  test('should list the page Button with its tabs after typing "button"', async ({ page }) => {
    await searchFor(page, 'button');

    await expect(getPageRow(page, 'Button')).toHaveAttribute('href', /\/components\/button\/$/);
    await expect(getTabRows(page).first()).toBeVisible();
    // The results are slotted into p-modal, so the dialog in its shadow root does not contain them.
    await expect(page.locator('p-modal').getByRole('heading', { name: 'Components', exact: true })).toBeVisible();
    await expect(getCount(page)).toHaveText(/^\d+ results$/);
  });

  test('should list the page Button before Button Pure after typing "Button API"', async ({ page }) => {
    await searchFor(page, 'Button API');

    const pageRows = getCategoryPageRows(page, 'Components');
    await expect(pageRows.nth(0)).toHaveAccessibleName('Button');
    await expect(pageRows.nth(1)).toHaveAccessibleName('Button Pure');
  });

  test('should mark the searched word in a title', async ({ page }) => {
    await searchFor(page, 'button');

    await expect(getPageRow(page, 'Button').locator('[id$="-title"] mark')).toHaveText(['Button']);
  });

  test('should show matched words in mark', async ({ page }) => {
    await searchFor(page, 'accordion examples');

    await expect(getSectionRows(page).locator('[id$="-excerpt"] mark').first()).toBeVisible();
  });

  test.describe('in a window 1280 px wide', () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('should show the first match of a section excerpt', async ({ page }) => {
      await searchFor(page, 'skipLinkTarget');

      const excerpt = getResultsArea(page).locator('a[href$="/components/carousel/api/#properties"] [id$="-excerpt"]');
      const mark = excerpt.locator('mark').first();
      await expect(mark).toBeAttached();
      // The excerpt is cut off at its right edge, so a mark beyond it is hidden.
      expect(await getRight(mark)).toBeLessThanOrEqual(await getRight(excerpt));
    });
  });

  test('should not list a component heading as a section after typing "select api"', async ({ page }) => {
    await searchFor(page, 'select api');

    await expect(getSectionRows(page).and(page.getByRole('link', { name: /^Select( Option)?$/ }))).toHaveCount(0);
    await expect(getSectionRow(page, 'Select › Properties').first()).toBeVisible();
    await expect(getSectionRow(page, 'Select Option › Properties').first()).toBeVisible();
  });

  test('should leave the # of the heading link out of the section excerpts', async ({ page }) => {
    await searchFor(page, 'select api');

    const excerpts = await getSectionRows(page).locator('[id$="-excerpt"]').allTextContents();
    expect(excerpts.length).toBeGreaterThan(0);
    // The link renders as a # right after the heading text, as in "Properties# Property".
    expect(excerpts.filter((excerpt) => /\S#(\s|$)/.test(excerpt))).toEqual([]);
  });

  test('should open the table of Select Option for "Select Option › Properties"', async ({ page }) => {
    await searchFor(page, 'select api');

    await getSectionRow(page, 'Select Option › Properties').first().click();

    await expect(page).toHaveURL(/\/components\/select\/api\/#select-option-properties$/);
    await expect(page.locator('p-heading#select-option-properties')).toHaveCount(1);
    await expect(page.locator('p-heading#properties')).toHaveCount(1);
  });

  test('should give each heading of a page with several component APIs its own id', async ({ page }) => {
    const components = [
      'drilldown',
      'multi-select',
      'radio-group',
      'segmented-control',
      'select',
      'stepper-horizontal',
      'table',
      'tabs',
      'text-list',
    ];
    for (const component of components) {
      await page.goto(`/components/${component}/api`);
      const ids = await page.locator('p-heading[id]').evaluateAll((headings) => headings.map(({ id }) => id));

      expect(ids.length).toBeGreaterThan(0);
      expect(
        ids.filter((id, index) => ids.indexOf(id) !== index),
        component
      ).toEqual([]);
    }
  });

  test('should close the dialog and open the page after clicking on a result', async ({ page }) => {
    await searchFor(page, 'button');

    await getPageRow(page, 'Button').click();

    await expect(getSearchModal(page)).toBeHidden();
    await expect(page).toHaveURL(/\/components\/button\//);
  });

  test.describe('should clear the query and the category after closing and reopening', () => {
    const closeActions: [string, (page: Page) => Promise<void>][] = [
      ['Escape', (page) => page.keyboard.press('Escape')],
      // The dialog sits in the middle, so the corner of the window is its backdrop.
      ['the backdrop', (page) => page.mouse.click(5, 5)],
      ['clicking a result', (page) => getRows(page).first().click()],
    ];

    for (const [name, close] of closeActions) {
      test(`after closing with ${name}`, async ({ page }) => {
        await expectClearedAfterClose(page, close);
      });
    }

    test.describe('on a touch screen', () => {
      test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

      test('after closing with the back arrow', async ({ page }) => {
        await expectClearedAfterClose(page, (page) => page.getByRole('button', { name: 'Close search' }).tap());
      });
    });
  });

  test('should close the dialog on the first Escape with text in the input', async ({ page }) => {
    await searchFor(page, 'button');
    await expect(getSearchInput(page)).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(getSearchModal(page)).toBeHidden();
  });

  test('should close the dialog on Escape from a focused result', async ({ page }) => {
    await searchFor(page, 'button');
    await getRows(page).first().focus();

    await page.keyboard.press('Escape');

    await expect(getSearchModal(page)).toBeHidden();
  });

  test('should show the back arrow only on a touch screen', async ({ page }) => {
    await openSearchModal(page);

    await expect(page.getByRole('button', { name: 'Close search' })).toBeHidden();
  });

  test('should not bring the text back from a search that was still waiting at close', async ({ page }) => {
    await openSearchModal(page);
    // The page clock times the last input against the close, without the time Playwright needs for its commands.
    await page.evaluate(() => {
      const win = window as Window & { inputAt?: number; closeAt?: number };
      document.addEventListener('input', () => (win.inputAt = performance.now()), true);
      document.addEventListener('keydown', ({ key }) => key === 'Escape' && (win.closeAt = performance.now()), true);
    });
    await getSearchInput(page).fill('button');
    await page.keyboard.press('Escape');
    // The input waits 400 ms before it searches, so the dialog closed while that wait was still running.
    expect(
      await page.evaluate(() => {
        const { inputAt, closeAt } = window as Window & { inputAt?: number; closeAt?: number };
        return (closeAt ?? Number.POSITIVE_INFINITY) - (inputAt ?? Number.NEGATIVE_INFINITY);
      })
    ).toBeLessThan(400);
    await expect(getSearchModal(page)).toBeHidden();
    await page.waitForTimeout(600);
    await expect(getRows(page)).toHaveCount(0);
    await openSearchModal(page);

    await expect(getSearchInput(page)).toHaveValue('');
    await expect(getRecommendationsHeading(page)).toBeVisible();
    await expect(getRows(page)).toHaveCount(0);
  });

  test('should show Searching while the typed text is searched', async ({ page }) => {
    await openSearchModal(page);
    await watchSearchingText(page);

    await getSearchInput(page).fill('form');
    await expect(getRows(page).first()).toBeVisible();

    expect(await wasSearchingTextShown(page)).toBe(true);
  });

  test('should block the rows of the previous text until the new text is searched', async ({ page }) => {
    await searchFor(page, 'accordion');
    // Only the new text lists this page, so its row shows that the new search has finished.
    const newRow = getPageRow(page, 'Pagination');
    await expect(newRow).toHaveCount(0);
    await watchBlockedResults(page);

    await getSearchInput(page).fill('pagination');
    await expect(newRow).toBeVisible();

    expect(await wereResultsBlocked(page)).toBe(true);
    await expect(getResultsArea(page)).not.toHaveAttribute('inert');
    await expect(getResultsArea(page)).toHaveAttribute('aria-busy', 'false');
  });

  test('should remove results after clearing the search', async ({ page }) => {
    await searchFor(page, 'button');

    await getSearchInput(page).fill('');

    await expect(getRows(page)).toHaveCount(0);
  });

  test('should treat spaces as no query', async ({ page }) => {
    await searchFor(page, 'button');

    await getSearchInput(page).fill('   ');

    await expect(getRecommendationsHeading(page)).toBeVisible();
    await expect(getRows(page)).toHaveCount(0);
  });

  test('should show "No results" for an unknown word', async ({ page }) => {
    await openSearchModal(page);
    await getSearchInput(page).fill('zzqqxxyy');

    await expect(page.getByText('No results for “zzqqxxyy”')).toBeVisible();
  });

  test('should show page text that looks like markup as text', async ({ page }) => {
    await searchFor(page, 'p-button');

    await expect(getSectionRows(page).first()).toBeVisible();
    await expect(getRows(page).locator(':is(p-button, script, template)')).toHaveCount(0);
  });

  test.describe('categories', () => {
    test('should select All for a new query', async ({ page }) => {
      await searchFor(page, 'form');

      await expect(getFilterTab(page, 'All')).toHaveAttribute('aria-selected', 'true');
      await expect(getSelectedFilterTabs(page)).toHaveText(['All']);
      await expect.poll(async () => new Set(await getCategoryHeadings(page).allTextContents()).size).toBeGreaterThan(1);
    });

    test('should only list Patterns pages after choosing Patterns', async ({ page }) => {
      await searchFor(page, 'form');

      await getFilterTab(page, 'Patterns').click();

      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);
      await expect(getSelectedFilterTabs(page)).toHaveText(['Patterns']);
    });

    test('should not show Searching when only the category changes', async ({ page }) => {
      await searchFor(page, 'form');
      await watchSearchingText(page);

      await getFilterTab(page, 'Patterns').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      expect(await wasSearchingTextShown(page)).toBe(false);
    });

    test('should block the rows of all categories until Patterns is searched', async ({ page }) => {
      await searchFor(page, 'form');
      await watchBlockedResults(page);

      await getFilterTab(page, 'Patterns').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      expect(await wereResultsBlocked(page)).toBe(true);
      await expect(getResultsArea(page)).not.toHaveAttribute('inert');
    });

    test('should name the category tabs and start them with All', async ({ page }) => {
      await searchFor(page, 'form');

      await expect(getFilter(page)).toBeAttached();
      await expect(getFilterHost(page).getByRole('tab').first()).toHaveAccessibleName('All');
      await expect(getFilterTab(page, 'Patterns')).toBeVisible();
    });

    test('should list all categories again after choosing All', async ({ page }) => {
      await searchFor(page, 'form');
      await getFilterTab(page, 'Patterns').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      await getFilterTab(page, 'All').click();

      await expect(getSelectedFilterTabs(page)).toHaveText(['All']);
      await expect.poll(async () => new Set(await getCategoryHeadings(page).allTextContents()).size).toBeGreaterThan(1);
    });

    test('should keep the category for a new query and clear it on close', async ({ page }) => {
      await searchFor(page, 'form');
      await getFilterTab(page, 'Patterns').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      await getSearchInput(page).fill('input');
      await waitForNextSearch(page);
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);
      await expect(getSelectedFilterTabs(page)).toHaveText(['Patterns']);

      await page.keyboard.press('Escape');
      await expect(getSearchModal(page)).toBeHidden();
      await searchFor(page, 'form');

      await expect(getSelectedFilterTabs(page)).toHaveText(['All']);
      await expect.poll(async () => new Set(await getCategoryHeadings(page).allTextContents()).size).toBeGreaterThan(1);
    });

    test('should say No results when the category has none', async ({ page }) => {
      await searchFor(page, 'accordion');

      await getFilterTab(page, 'Help').click();

      await expect(page.getByText('No results for “accordion”')).toBeVisible();
    });

    test('should not show the category tabs without a query', async ({ page }) => {
      await openSearchModal(page);

      await expect(getRecommendationsHeading(page)).toBeVisible();
      await expect(getFilter(page)).toHaveCount(0);
    });
  });

  test.describe('keys', () => {
    test('should open the first result on Enter', async ({ page }) => {
      await searchFor(page, 'button');
      const href = await getRows(page)
        .first()
        .evaluate((link: HTMLAnchorElement) => link.href);

      await getSearchInput(page).press('Enter');

      await expect(getSearchModal(page)).toBeHidden();
      // A page's address leads on to its first tab, so only the start of the address is the row's.
      await expect(page).toHaveURL((url) => url.href.startsWith(href));
    });

    test('should reach a result with Tab and open it with Enter', async ({ page }) => {
      await searchFor(page, 'button');
      const isRowFocused = () => page.evaluate((row) => !!document.activeElement?.matches(row), ROW);

      for (let tabs = 0; tabs < 30 && !(await isRowFocused()); tabs++) {
        await page.keyboard.press('Tab');
      }
      expect(await isRowFocused()).toBe(true);
      const href = await page.evaluate(() => (document.activeElement as HTMLAnchorElement).href);
      await page.keyboard.press('Enter');

      await expect(getSearchModal(page)).toBeHidden();
      await expect(page).toHaveURL((url) => url.href.startsWith(href));
    });

    test('should not open a row of the previous query on Enter', async ({ page }) => {
      await searchFor(page, 'button');
      const input = getSearchInput(page);
      const url = page.url();

      // Enter comes before the delayed search for the new text has started.
      await input.pressSequentially('s');
      await input.press('Enter');
      await waitForNextSearch(page);

      await expect(getSearchModal(page)).toBeVisible();
      await expect(page).toHaveURL(url);
    });

    test('should do nothing on Enter without a result', async ({ page }) => {
      await openSearchModal(page);
      const input = getSearchInput(page);
      await input.fill('zzqqxxyy');
      await expect(page.getByText('No results for “zzqqxxyy”')).toBeVisible();

      await input.press('Enter');
      // A reload would close the dialog, so a second search only succeeds without one.
      await input.fill('button');

      await expect(getRows(page).first()).toBeVisible();
      await expect(page).not.toHaveURL(/search-input/);
    });

    test('should keep the input in view while the results scroll', async ({ page }) => {
      await searchFor(page, 'button');

      await getRows(page).last().scrollIntoViewIfNeeded();

      await expect(getSearchInput(page)).toBeInViewport();
    });
  });

  test.describe('height', () => {
    const measure = async (page: Page) => {
      const height = await page.locator('p-modal .modal').evaluate(async (element) => {
        // The dialog slides in on open, so it is measured once it stands still.
        await Promise.all(element.getAnimations().map((animation) => animation.finished));
        return Math.round(element.getBoundingClientRect().height);
      });
      const { top } = await getEdges(getSearchInput(page));
      return { height, inputTop: Math.round(top) };
    };

    const measureStates = async (page: Page) => {
      await openSearchModal(page);
      await expect(getRecommendationsHeading(page)).toBeVisible();
      const recommendations = await measure(page);

      await getSearchInput(page).fill('button');
      await expect(getRows(page).first()).toBeVisible();
      const results = await measure(page);

      await getSearchInput(page).fill('zzqqxxyy');
      await expect(page.getByText('No results for “zzqqxxyy”')).toBeVisible();
      const noResults = await measure(page);

      return { recommendations, results, noResults };
    };

    test.describe('in a window 900 px high', () => {
      test.use({ viewport: { width: 1280, height: 900 } });

      test('should keep the dialog height and the input position for recommendations, results and no results', async ({
        page,
      }) => {
        const { recommendations, results, noResults } = await measureStates(page);

        expect(results).toEqual(recommendations);
        expect(noResults).toEqual(recommendations);
      });
    });

    test.describe('in a window 600 px high', () => {
      test.use({ viewport: { width: 1280, height: 600 } });

      // Below 40rem the whole dialog scrolls, so its height follows long content and only the input holds its place.
      test('should keep the input position for recommendations, results and no results', async ({ page }) => {
        const { recommendations, results, noResults } = await measureStates(page);

        expect(results.inputTop).toBe(recommendations.inputTop);
        expect(noResults.inputTop).toBe(recommendations.inputTop);
      });
    });
  });

  test.describe('shortcut', () => {
    test('should open the search with Control+K', async ({ page }) => {
      await page.locator('body').click({ position: { x: 1, y: 1 } });
      await page.keyboard.press('Control+k');

      await expect(getSearchModal(page)).toBeVisible();
      await expect(getSearchInput(page)).toBeFocused();
      await expect(getSearchInput(page)).toHaveValue('');
    });

    test('should open the search with Meta+K', async ({ page }) => {
      await page.locator('body').click({ position: { x: 1, y: 1 } });
      await page.keyboard.press('Meta+k');

      await expect(getSearchModal(page)).toBeVisible();
      await expect(getSearchInput(page)).toBeFocused();
      await expect(getSearchInput(page)).toHaveValue('');
    });

    for (const keys of ['Control+Shift+K', 'Meta+Shift+K', 'Control+Alt+K']) {
      test(`should leave ${keys} to the browser`, async ({ page }) => {
        await page.locator('body').click({ position: { x: 1, y: 1 } });
        // Added after the page's own listener, so it sees whether that listener took the key.
        await page.evaluate(() =>
          window.addEventListener('keydown', (event) => {
            (window as Window & { wasKeyTaken?: boolean }).wasKeyTaken = event.defaultPrevented;
          })
        );

        await page.keyboard.press(keys);

        expect(await page.evaluate(() => (window as Window & { wasKeyTaken?: boolean }).wasKeyTaken)).toBe(false);
        await expect(getSearchModal(page)).toBeHidden();
      });
    }

    test('should keep the search open and the typed text on Control+K', async ({ page }) => {
      await openSearchModal(page);
      await getSearchInput(page).fill('button');

      await page.keyboard.press('Control+k');

      await expect(getSearchModal(page)).toBeVisible();
      await expect(getSearchInput(page)).toHaveValue('button');
    });

    test.describe('in a window 1280 px wide', () => {
      test.use({ viewport: { width: 1280, height: 900 } });

      test('should show the shortcut on the search button', async ({ page }) => {
        await expect(getOpenSearchButtonHost(page)).toHaveText(/^Search\s*(⌘ K|Ctrl K)$/);
        await expect(getOpenSearchButton(page)).toHaveAccessibleName('Search');
      });
    });

    test.describe('in a window 480 px wide', () => {
      test.use({ viewport: { width: 480, height: 900 } });

      test("should hide the search button's label below 760 px", async ({ page }) => {
        // A visually hidden label keeps a 1 px box, which Playwright counts as visible.
        const labelWidth = await getOpenSearchButton(page)
          .locator('.label')
          .evaluate((element) => element.getBoundingClientRect().width);

        expect(labelWidth).toBeLessThanOrEqual(1);
        await expect(getOpenSearchButton(page)).toHaveAccessibleName('Search');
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

      await expect(getRows(page).first()).toBeVisible();
    });
  });

  test.describe('without index entry', () => {
    test.use({
      // Playwright reads an array of two as a value and its options, so both messages share one pattern.
      expectedConsole: [
        /Failed to load resource: net::ERR_FAILED .*\/pagefind\/pagefind-entry\.json\?ts=\d+$|^Failed to load Pagefind metadata/,
      ],
    });

    test('should say the index is not available and recover', async ({ page }) => {
      await page.route('**/pagefind/pagefind-entry.json*', (route) => route.abort());
      await openSearchModal(page);
      const input = getSearchInput(page);
      await input.fill('button');

      await expect(page.getByText('The search index is not available.')).toBeVisible();

      await page.unroute('**/pagefind/pagefind-entry.json*');
      await input.fill('accordion');

      await expect(getRows(page).first()).toBeVisible();
    });
  });
});
