import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@porsche-design-system/testing/playwright';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => (window as any).componentsReady());
});

const getOpenSearchButton = (page: Page) => page.getByRole('button', { name: 'Search' });
// The label is slotted into p-button, so the text sits on the host and not in the button of its shadow root.
const getOpenSearchButtonHost = (page: Page) => page.locator('p-button', { has: getOpenSearchButton(page) });
const getSearchModal = (page: Page) => page.getByRole('dialog', { name: 'Search' });
const getSearchInput = (page: Page) => page.getByPlaceholder('What are you looking for?');
const getSearchPages = (page: Page) => page.locator('.search-page');
const getRecommendationsHeading = (page: Page) => page.getByRole('heading', { name: 'Recommended links' });
const getActiveLink = (page: Page) => page.locator('p-modal a[data-active]');
const getResultLinks = (page: Page) => page.locator('p-modal .search-page a');
const getResultsArea = (page: Page) => page.locator('p-modal .overflow-y-auto');
const getCategoryButton = (page: Page, name: string) =>
  page.locator('p-modal').getByRole('button', { name, exact: true });
const getCategoryButtonHost = (page: Page, name: string) =>
  page.locator('p-modal p-button', { has: page.getByRole('button', { name, exact: true }) });
// The React wrapper sets the variant as a property, so the host has no attribute for it.
const getNonSecondaryCategories = (page: Page) =>
  page
    .getByRole('group', { name: 'Filter by category' })
    .locator('p-button')
    .evaluateAll((hosts) =>
      hosts
        .filter((host) => (host as HTMLElement & { variant: string }).variant !== 'secondary')
        .map((host) => host.textContent)
    );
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
    const area = document.querySelector('p-modal .overflow-y-auto');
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
  page.evaluate(() => {
    const win = window as Window & { wereResultsShown?: boolean };
    win.wereResultsShown = false;
    const check = () => {
      const modal = document.querySelector('p-modal') as HTMLElement & { open: boolean };
      if (modal.open && modal.querySelector('.search-page')) win.wereResultsShown = true;
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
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

  test.describe('in a window 1280 px wide', () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('should show the first match of a section excerpt', async ({ page }) => {
      await searchFor(page, 'skipLinkTarget');

      const excerpt = page.locator('.search-section a[href$="/components/carousel/api/#properties"] [id$="-excerpt"]');
      const mark = excerpt.locator('mark').first();
      await expect(mark).toBeAttached();
      // The excerpt is cut off at its right edge, so a mark beyond it is hidden.
      expect(await getRight(mark)).toBeLessThanOrEqual(await getRight(excerpt));
    });
  });

  test('should not list a component heading as a section after typing "select api"', async ({ page }) => {
    await searchFor(page, 'select api');

    await expect(page.locator('.search-section').getByRole('link', { name: /^#\s*Select( Option)?$/ })).toHaveCount(0);
    await expect(
      page
        .locator('.search-section')
        .getByRole('link', { name: /^#\s*Select › Properties$/ })
        .first()
    ).toBeVisible();
    await expect(
      page
        .locator('.search-section')
        .getByRole('link', { name: /^#\s*Select Option › Properties$/ })
        .first()
    ).toBeVisible();
  });

  test('should leave the # of the heading link out of the section excerpts', async ({ page }) => {
    await searchFor(page, 'select api');

    const excerpts = await page.locator('.search-section [id$="-excerpt"]').allTextContents();
    expect(excerpts.length).toBeGreaterThan(0);
    // The link renders as a # right after the heading text, as in "Properties# Property".
    expect(excerpts.filter((excerpt) => /\S#(\s|$)/.test(excerpt))).toEqual([]);
  });

  test('should open the table of Select Option for "Select Option › Properties"', async ({ page }) => {
    await searchFor(page, 'select api');

    await page
      .locator('.search-section')
      .getByRole('link', { name: /^#\s*Select Option › Properties$/ })
      .first()
      .click();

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
    await openSearchModal(page);
    await getSearchInput(page).fill('button');

    await page.locator('.search-tab').first().getByRole('link').first().click();
    await expect(getSearchModal(page)).toBeHidden();
    await expect(page).toHaveURL(/\/components\/button\//);
  });

  test.describe('should clear the query and the category after closing and reopening', () => {
    const closeActions: [string, (page: Page) => Promise<void>][] = [
      ['the X', (page) => page.getByRole('button', { name: 'Dismiss modal' }).click()],
      ['Escape', (page) => page.keyboard.press('Escape')],
      ['clicking a result', (page) => getSearchPages(page).first().getByRole('link').first().click()],
    ];

    for (const [name, close] of closeActions) {
      test(`after closing with ${name}`, async ({ page }) => {
        await searchFor(page, 'button');
        await getCategoryButton(page, 'Components').click();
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
        await expect(getSearchPages(page)).toHaveCount(0);
        await expect(page.getByRole('group', { name: 'Filter by category' })).toHaveCount(0);
        expect(await wereResultsShownInOpenModal(page)).toBe(false);
      });
    }
  });

  test('should close the dialog on the first Escape with text in the input', async ({ page }) => {
    await searchFor(page, 'button');
    await expect(getSearchInput(page)).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(getSearchModal(page)).toBeHidden();
  });

  test('should not bring the text back from a search that was still waiting at close', async ({ page }) => {
    await openSearchModal(page);
    // The page clock times the last input against the close, without the time Playwright needs for its commands.
    await page.evaluate(() => {
      const win = window as Window & { inputAt?: number; closeAt?: number };
      document.addEventListener('input', () => (win.inputAt = performance.now()), true);
      document.addEventListener('click', () => (win.closeAt = performance.now()), true);
    });
    const dismissButton = page.getByRole('button', { name: 'Dismiss modal' });
    // A trial waits for the dialog to stand still, so the real click lands within the wait.
    await dismissButton.click({ trial: true });
    await getSearchInput(page).fill('button');
    await dismissButton.click();
    // The input waits 400 ms before it searches, so the dialog closed while that wait was still running.
    expect(
      await page.evaluate(() => {
        const { inputAt, closeAt } = window as Window & { inputAt?: number; closeAt?: number };
        return (closeAt ?? Number.POSITIVE_INFINITY) - (inputAt ?? Number.NEGATIVE_INFINITY);
      })
    ).toBeLessThan(400);
    await expect(getSearchModal(page)).toBeHidden();
    await page.waitForTimeout(600);
    await expect(getSearchPages(page)).toHaveCount(0);
    await openSearchModal(page);

    await expect(getSearchInput(page)).toHaveValue('');
    await expect(getRecommendationsHeading(page)).toBeVisible();
    await expect(getSearchPages(page)).toHaveCount(0);
  });

  test('should show Searching while the typed text is searched', async ({ page }) => {
    await openSearchModal(page);
    await watchSearchingText(page);

    await getSearchInput(page).fill('form');
    await expect(getSearchPages(page).first()).toBeVisible();

    expect(await wasSearchingTextShown(page)).toBe(true);
  });

  test('should block the rows of the previous text until the new text is searched', async ({ page }) => {
    await searchFor(page, 'form');
    await watchBlockedResults(page);

    await getSearchInput(page).fill('input');
    await expect(page.getByText(/^\d+ results? for input$/)).toBeVisible();

    expect(await wereResultsBlocked(page)).toBe(true);
    await expect(getResultsArea(page)).not.toHaveAttribute('inert');
    await expect(getResultsArea(page)).toHaveAttribute('aria-busy', 'false');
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

  test.describe('categories', () => {
    test('should only list Patterns pages after choosing Patterns', async ({ page }) => {
      await searchFor(page, 'form');

      await getCategoryButton(page, 'Patterns').click();

      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);
      await expect(getCategoryButton(page, 'Patterns')).toHaveAttribute('aria-pressed', 'true');
      await expect(getCategoryButtonHost(page, 'Patterns')).toHaveJSProperty('variant', 'primary');
      expect(await getNonSecondaryCategories(page)).toEqual(['Patterns']);
    });

    test('should not show Searching when only the category changes', async ({ page }) => {
      await searchFor(page, 'form');
      await watchSearchingText(page);

      await getCategoryButton(page, 'Patterns').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      expect(await wasSearchingTextShown(page)).toBe(false);
    });

    test('should block the rows of all categories until Patterns is searched', async ({ page }) => {
      await searchFor(page, 'form');
      await watchBlockedResults(page);

      await getCategoryButton(page, 'Patterns').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      expect(await wereResultsBlocked(page)).toBe(true);
      await expect(getResultsArea(page)).not.toHaveAttribute('inert');
    });

    test('should name the category buttons as a group', async ({ page }) => {
      await searchFor(page, 'form');

      await expect(
        page.getByRole('group', { name: 'Filter by category' }).getByRole('button', { name: 'Patterns', exact: true })
      ).toBeVisible();
    });

    test('should list all categories again after pressing Patterns twice', async ({ page }) => {
      await searchFor(page, 'form');
      const button = getCategoryButton(page, 'Patterns');
      await button.click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      await button.click();

      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await expect(getCategoryButtonHost(page, 'Patterns')).toHaveJSProperty('variant', 'secondary');
      expect(await getNonSecondaryCategories(page)).toEqual([]);
      await expect.poll(async () => new Set(await getCategoryHeadings(page).allTextContents()).size).toBeGreaterThan(1);
    });

    test('should keep the category for a new query and clear it on close', async ({ page }) => {
      await searchFor(page, 'form');
      await getCategoryButton(page, 'Patterns').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      await getSearchInput(page).fill('input');
      await expect(page.getByText(/^\d+ results? for input$/)).toBeVisible();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      await page.getByRole('button', { name: 'Dismiss modal' }).click();
      await expect(getSearchModal(page)).toBeHidden();
      await openSearchModal(page);

      await getSearchInput(page).fill('form');
      await expect(page.getByText(/^\d+ results for form$/)).toBeVisible();
      await expect(page.locator('p-modal').getByRole('button', { pressed: true })).toHaveCount(0);
      await expect.poll(async () => new Set(await getCategoryHeadings(page).allTextContents()).size).toBeGreaterThan(1);
    });

    test('should say No results when the category has none', async ({ page }) => {
      await searchFor(page, 'accordion');

      await getCategoryButton(page, 'Help').click();

      await expect(page.getByText('No results for “accordion”')).toBeVisible();
    });

    test('should not show the category buttons without a query', async ({ page }) => {
      await openSearchModal(page);

      await expect(getRecommendationsHeading(page)).toBeVisible();
      await expect(getCategoryButton(page, 'Patterns')).toHaveCount(0);
    });

    test.describe('with forced colors', () => {
      test.use({ forcedColors: 'active' });

      test('should mark only the chosen category with a check icon', async ({ page }) => {
        await searchFor(page, 'form');

        await getCategoryButton(page, 'Patterns').click();

        await expect(getCategoryButtonHost(page, 'Patterns')).toHaveJSProperty('icon', 'check');
        await expect(getCategoryButtonHost(page, 'Patterns').locator('p-icon')).toBeVisible();
        await expect(
          page.getByRole('group', { name: 'Filter by category' }).locator('p-button').locator('p-icon')
        ).toHaveCount(1);
      });
    });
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

    test('should keep the input in view while the results scroll', async ({ page }) => {
      await searchFor(page, 'button');

      await getSearchPages(page).last().scrollIntoViewIfNeeded();

      await expect(getSearchInput(page)).toBeInViewport();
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
      await page.getByRole('button', { name: 'Dismiss modal' }).click();
      await expect(getSearchModal(page)).toBeHidden();
      await openSearchModal(page);

      await expect(getRecommendationsHeading(page)).toBeVisible();
      await expect(getActiveLink(page)).toHaveCount(0);
    });

    test('should keep a highlighted row below the input', async ({ page }) => {
      await searchFor(page, 'button');
      const input = getSearchInput(page);

      for (let i = 0; i < 25; i++) {
        await input.press('ArrowDown');
      }
      await expect(getResultLinks(page).nth(24)).toHaveAttribute('data-active');

      const row = await getEdges(getActiveLink(page));
      const field = await getEdges(input);
      const results = await getEdges(getResultsArea(page));
      expect(row.top).toBeGreaterThanOrEqual(field.bottom);
      expect(row.top).toBeGreaterThanOrEqual(results.top);
      expect(row.bottom).toBeLessThanOrEqual(results.bottom);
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
      await expect(getSearchPages(page).first()).toBeVisible();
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

      await expect(getSearchPages(page).first()).toBeVisible();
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

      await expect(getSearchPages(page).first()).toBeVisible();
    });
  });
});
