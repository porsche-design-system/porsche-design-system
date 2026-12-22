import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@porsche-design-system/testing/playwright';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => (window as any).componentsReady());
});

// A row is a link in the list of a category, so the recommended links of the same area are none.
const ROW = '#search-results ol a';
// A tab's own row is the link in the pinned box of its list item, and its matches are the links of the list below it.
// A page without tabs has such a row too.
const TAB_ROW = '#search-results ol > li > div > a';
const MATCH_ROW = '#search-results ol > li > ul a';
// A row holds its icon, then its text, then the Open hint. The text is the title and a second line below it.
const TITLE = ':scope > span:nth-child(2) > span:first-child';
const SECOND_LINE = ':scope > span:nth-child(2) > span:nth-child(2)';

const getOpenSearchButton = (page: Page) => page.getByRole('button', { name: 'Search' });
const getSearchModal = (page: Page) => page.getByRole('dialog', { name: 'Search' });
const getSearchInput = (page: Page) => page.getByPlaceholder('What are you looking for?');
const getResultsArea = (page: Page) => page.locator('#search-results');
const getRows = (page: Page) => page.locator(ROW);
const getTabRows = (page: Page) => page.locator(TAB_ROW);
const getMatchRows = (page: Page) => page.locator(MATCH_ROW);
const getTabRow = (page: Page, name: string) =>
  getTabRows(page).filter({ has: page.locator(TITLE, { hasText: new RegExp(`^${name}$`) }) });
const getTabAddresses = (page: Page) =>
  getTabRows(page).evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
// A match is told apart by its address, as its title also holds its page and tab.
const getMatchRow = (page: Page, address: string) => page.locator(`${MATCH_ROW}[href$="${address}"]`);
// The page and tab before a match title are a span, the title itself is text and marks.
const getMatchTitles = (page: Page) =>
  getMatchRows(page).evaluateAll((links) =>
    links.map((link) =>
      [...(link.querySelector(':scope > span:nth-child(2) > span')?.childNodes ?? [])]
        .filter((node) => !(node instanceof HTMLSpanElement))
        .map((node) => node.textContent)
        .join('')
        .trim()
    )
  );
const getRecommendationsHeading = (page: Page) => page.getByRole('heading', { name: 'Recommended links' });
const getCount = (page: Page) => page.locator('p-modal p').filter({ hasText: /^\d+ results?$/ });
// The text a screen reader is told when it changes.
const getAnnouncement = (page: Page) => page.locator('#search-status');
const getFilter = (page: Page) => page.getByRole('tablist', { name: 'Filter by category' });
// The tablist sits in the shadow root of p-tabs-bar and the tabs are slotted, so they are found through the host.
const getFilterHost = (page: Page) => page.locator('p-modal p-tabs-bar');
const getFilterTab = (page: Page, name: string) => getFilterHost(page).getByRole('tab', { name, exact: true });
const getSelectedFilterTabs = (page: Page) => getFilterHost(page).getByRole('tab', { selected: true });
const getCategoryHeadings = (page: Page) => getResultsArea(page).locator(':scope > div > div > h3');
const getEdges = (locator: Locator) =>
  locator.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });
const getRight = (locator: Locator) => locator.evaluate((element) => element.getBoundingClientRect().right);
// How far the focus ring of a focused link reaches outside it.
const getRing = (locator: Locator) =>
  locator.evaluate((element) => {
    const { outlineWidth, outlineOffset } = getComputedStyle(element);
    return Number.parseFloat(outlineWidth) + Number.parseFloat(outlineOffset);
  });
const scrollResultsToEnd = (page: Page) =>
  getResultsArea(page).evaluate((area) => {
    area.scrollTop = area.scrollHeight;
    return area.scrollTop;
  });
const getResultsScrollTop = (page: Page) => getResultsArea(page).evaluate((area) => area.scrollTop);
const getSearchWorkers = (page: Page) =>
  page.workers().filter((worker) => worker.url().includes('/pagefind/pagefind-worker.js'));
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
// A clicked result closes the dialog and opens its page only later, so a listener records the click itself.
const watchResultClicks = (page: Page) =>
  page.evaluate(() =>
    document.addEventListener(
      'click',
      ({ target }) => {
        if ((target as Element).closest('#search-results a')) {
          (window as Window & { wasResultClicked?: boolean }).wasResultClicked = true;
        }
      },
      true
    )
  );
const wasResultClicked = (page: Page) =>
  page.evaluate(() => (window as Window & { wasResultClicked?: boolean }).wasResultClicked);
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

// Waits until the text typed by the action is searched. The observer is in place before the action, so a search that
// is over before the next command is seen too.
const waitForSearchAfter = async (page: Page, type: () => Promise<void>) => {
  await watchSearchingText(page);
  await type();
  await expect.poll(() => wasSearchingTextShown(page)).toBe(true);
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

  test('should list the tabs of Button with their matches after typing "button"', async ({ page }) => {
    await searchFor(page, 'button');

    await expect(getTabRow(page, 'Button API')).toHaveAttribute('href', /\/components\/button\/api\/$/);
    await expect(getTabRow(page, 'Button Usage')).toHaveAttribute('href', /\/components\/button\/usage\/$/);
    await expect(getMatchRows(page).first()).toBeVisible();
    await expect(getCategoryHeadings(page).filter({ hasText: /^Components$/ })).toBeVisible();
    await expect(getCount(page)).toHaveText(/^\d+ results$/);
  });

  test('should announce the number of results of a search', async ({ page }) => {
    await openSearchModal(page);
    // In the page before a search, as a screen reader is told only a change of the text.
    await expect(getAnnouncement(page)).toHaveAttribute('aria-live', 'polite');
    await expect(getAnnouncement(page)).toHaveText('');
    // The results area is inert while a search runs.
    await expect(getResultsArea(page).locator('#search-status')).toHaveCount(0);

    await getSearchInput(page).fill('button');
    await expect(getRows(page).first()).toBeVisible();

    const count = (await getCount(page).innerText()).match(/\d+/)?.[0];
    await expect(getAnnouncement(page)).toHaveText(`${count} results for button`);
  });

  test('should announce that a search found nothing', async ({ page }) => {
    await openSearchModal(page);

    await getSearchInput(page).fill('zzqqxxyy');

    await expect(getAnnouncement(page)).toHaveText('No results for “zzqqxxyy”');
  });

  test('should not list a page that only leads on to its first tab', async ({ page }) => {
    await searchFor(page, 'button');

    await expect(getTabRow(page, 'Button')).toHaveCount(0);
    expect((await getTabAddresses(page)).filter((address) => /\/components\/button\/$/.test(address))).toEqual([]);
  });

  test('should show the address of a tab below its title', async ({ page }) => {
    await searchFor(page, 'button');

    await expect(getTabRow(page, 'Button API').locator(SECOND_LINE)).toHaveText('/components/button/api');
  });

  test('should show the tab of a row in grey after its page', async ({ page }) => {
    await searchFor(page, 'button');

    const title = getTabRow(page, 'Button API').locator(TITLE);
    await expect(title.locator(':scope > span')).toHaveText('API');
    const [tabColor, pageColor] = await title.evaluate((element) => [
      getComputedStyle(element.querySelector(':scope > span') as Element).color,
      getComputedStyle(element).color,
    ]);
    expect(tabColor).not.toBe(pageColor);
    // The row is read out with a space between the two.
    await expect(getTabRow(page, 'Button API')).toHaveAccessibleName('Button API');
  });

  test('should describe a row by the text around its match and not by its address', async ({ page }) => {
    await searchFor(page, 'button');
    // The second line of this row is its address, as its matches are listed below it.
    await expect(getTabRow(page, 'Button API')).toHaveAccessibleDescription('');
    const match = getMatchRow(page, '/components/button/api/#properties');
    await expect(match).toHaveAccessibleDescription((await match.locator(SECOND_LINE).innerText()).trim());

    // Roadmap has no tabs, and only its first paragraph holds both words.
    await waitForSearchAfter(page, () => getSearchInput(page).fill('chronological prioritization'));
    await expect(getTabRow(page, 'Roadmap')).toHaveAccessibleName('Roadmap');
    await expect(getTabRow(page, 'Roadmap')).toHaveAccessibleDescription(/chronological prioritization/);
  });

  test('should show the text around the match below a row that has no matches to list', async ({ page }) => {
    // Roadmap has no tabs, and only its first paragraph holds both words.
    await searchFor(page, 'chronological prioritization');

    await expect(getMatchRows(page)).toHaveCount(0);
    const secondLine = getTabRow(page, 'Roadmap').locator(SECOND_LINE);
    await expect(secondLine).toContainText('chronological prioritization');
    await expect(secondLine.locator('mark').first()).toHaveText('chronological');
  });

  test('should list the matches of a tab below its row', async ({ page }) => {
    await searchFor(page, 'button');

    const matches = page
      .locator('#search-results ol > li', { has: page.locator(':scope > div > a[href$="/components/button/api/"]') })
      .locator('ul a');
    await expect(matches.first()).toHaveAttribute('href', /\/components\/button\/api\/#properties$/);
    expect(
      (await matches.evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))).filter(
        (address) => !address.includes('/components/button/api/#')
      )
    ).toEqual([]);
  });

  test('should name a match with its page and tab', async ({ page }) => {
    await searchFor(page, 'button');

    const match = getMatchRow(page, '/components/button/api/#properties');
    // The page and tab come first for screen readers, as the row of the tab above is not part of the name.
    await expect(match).toHaveAccessibleName('Button API Properties');
    await expect(match.locator(TITLE)).toHaveText('Button API Properties');
  });

  test('should list a section named like its tab at its own address and name the tab once', async ({ page }) => {
    // Button's Usage tab holds the first word in its section Usage and the second in Custom states.
    await searchFor(page, 'frustration progressive');

    const match = getMatchRow(page, '/components/button/usage/#usage');
    await expect(match).toHaveAccessibleName('Button Usage');
    await expect(getMatchRow(page, '/components/button/usage/#custom-states')).toBeVisible();
  });

  test('should list every match of every tab', async ({ page }) => {
    await searchFor(page, 'button');

    const addresses = await getMatchRows(page).evaluateAll((links) =>
      links.map((link) => link.getAttribute('href') ?? '')
    );
    // Button has more matches than the 5 the results once stopped at.
    expect(addresses.filter((address) => address.includes('/components/button/')).length).toBeGreaterThan(5);
  });

  test('should list a typed tab first on every page that has the tab', async ({ page }) => {
    await searchFor(page, 'Button API');

    await expect(getMatchRow(page, '/components/button/api/#properties')).toBeVisible();
    await expect(getMatchRow(page, '/components/button-pure/api/#properties')).toBeVisible();
    const addresses = await getTabAddresses(page);
    const toPage = (address: string) => address.split('/').slice(0, 3).join('/');
    for (const address of addresses.filter((address) => address.endsWith('/api/'))) {
      expect(addresses.find((candidate) => toPage(candidate) === toPage(address))).toBe(address);
    }
    // Popover has no API tab, and still shows where the words were found.
    await expect(getTabRow(page, 'Popover Configurator')).toBeVisible();
  });

  test('should list the tabs of Button before those of Button Pure after typing "Button API"', async ({ page }) => {
    await searchFor(page, 'Button API');

    // A category is its heading followed by the list of its tabs.
    const pages = await getResultsArea(page)
      .locator(':scope > div > div', { has: page.locator(':scope > h3', { hasText: /^\s*Components\s*$/ }) })
      .locator(':scope > ol > li > div > a')
      .evaluateAll((links) => links.map((link) => (link.getAttribute('href') ?? '').split('/')[2]));
    expect(pages.filter((name, index) => name !== pages[index - 1]).slice(0, 2)).toEqual(['button', 'button-pure']);
  });

  test('should mark and underline the searched word in a title', async ({ page }) => {
    await searchFor(page, 'button');

    const marks = getTabRow(page, 'Button API').locator(TITLE).locator('mark');
    await expect(marks).toHaveText(['Button']);
    await expect(marks).toHaveCSS('text-decoration-line', 'underline');
  });

  test('should show matched words in mark below a match', async ({ page }) => {
    await searchFor(page, 'accordion examples');

    await expect(getMatchRows(page).locator(SECOND_LINE).locator('mark').first()).toBeVisible();
  });

  test.describe('in a window 1280 px wide', () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('should show the first match of the excerpt below a match', async ({ page }) => {
      await searchFor(page, 'skipLinkTarget');

      const excerpt = getMatchRow(page, '/components/carousel/api/#properties').locator(SECOND_LINE);
      const mark = excerpt.locator('mark').first();
      await expect(mark).toBeAttached();
      // The excerpt is cut off at its right edge, so a mark beyond it is hidden.
      expect(await getRight(mark)).toBeLessThanOrEqual(await getRight(excerpt));
    });
  });

  test('should not list a component heading as a match after typing "select api"', async ({ page }) => {
    await searchFor(page, 'select api');

    const titles = await getMatchTitles(page);
    expect(titles.filter((title) => /^Select( Option)?$/.test(title))).toEqual([]);
    expect(titles).toContain('Select › Properties');
    expect(titles).toContain('Select Option › Properties');
  });

  test('should not list a component heading as a match after typing "text list api"', async ({ page }) => {
    await searchFor(page, 'text list api');

    const titles = await getMatchTitles(page);
    expect(titles.filter((title) => /^Text List( Item)?$/.test(title))).toEqual([]);
    expect(titles).toContain('Text List › Properties');
  });

  test('should leave the # of the heading link out of the excerpts', async ({ page }) => {
    await searchFor(page, 'select api');

    const excerpts = await getMatchRows(page).locator(SECOND_LINE).allTextContents();
    expect(excerpts.length).toBeGreaterThan(0);
    // The link renders as a # right after the heading text, as in "Properties# Property".
    expect(excerpts.filter((excerpt) => /\S#(\s|$)/.test(excerpt))).toEqual([]);
  });

  test('should open the table of Select Option for "Select Option › Properties"', async ({ page }) => {
    await searchFor(page, 'select api');

    await getMatchRow(page, '/components/select/api/#select-option-properties').click();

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

    await getTabRow(page, 'Button API').click();

    await expect(getSearchModal(page)).toBeHidden();
    await expect(page).toHaveURL(/\/components\/button\/api\//);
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

      test('after closing with Cancel', async ({ page }) => {
        await expectClearedAfterClose(page, (page) => page.getByRole('button', { name: 'Cancel' }).tap());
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

  test('should show Cancel only on a touch screen', async ({ page }) => {
    await openSearchModal(page);

    await expect(page.getByRole('button', { name: 'Cancel' })).toBeHidden();
  });

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

    test('should close without opening a result on Enter on Cancel', async ({ page }) => {
      await searchFor(page, 'button');
      await watchResultClicks(page);
      await page.getByRole('button', { name: 'Cancel' }).focus();

      await page.keyboard.press('Enter');

      await expect(getSearchModal(page)).toBeHidden();
      expect(await wasResultClicked(page)).toBe(undefined);
    });
  });

  test('should not bring the text back from a search that was still waiting at close', async ({ page }) => {
    await openSearchModal(page);
    // The paused page clock holds the input's 400 ms wait, so the close comes first however slow a command is.
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    await getSearchInput(page).fill('button');
    await page.keyboard.press('Escape');
    // Past the wait. A search that the close did not stop starts here.
    await page.clock.runFor(600);
    await page.clock.resume();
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
    // Only the new text lists this tab, so its row shows that the new search has finished.
    const newRow = getTabRow(page, 'Pagination API');
    await expect(newRow).toHaveCount(0);
    await watchBlockedResults(page);

    await getSearchInput(page).fill('pagination');
    await expect(newRow).toBeVisible();

    expect(await wereResultsBlocked(page)).toBe(true);
    await expect(getResultsArea(page)).not.toHaveAttribute('inert');
    await expect(getResultsArea(page)).toHaveAttribute('aria-busy', 'false');
  });

  test('should keep the results busy in one stretch from a typed text to its results', async ({ page }) => {
    await searchFor(page, 'accordion');
    await getResultsArea(page).evaluate((area) => {
      const win = window as Window & { busyLog?: (string | null)[] };
      win.busyLog = [];
      new MutationObserver(() => win.busyLog?.push(area.getAttribute('aria-busy'))).observe(area, {
        attributeFilter: ['aria-busy'],
      });
    });

    await getSearchInput(page).fill('pagination');
    await expect(getTabRow(page, 'Pagination API')).toBeVisible();

    expect(await page.evaluate(() => (window as Window & { busyLog?: (string | null)[] }).busyLog)).toEqual([
      'true',
      'false',
    ]);
  });

  test('should show the results of a new text from the top', async ({ page }) => {
    // A typed tab name opens the matches of every page, so both lists are longer than the results area.
    await searchFor(page, 'button api');
    expect(await scrollResultsToEnd(page)).toBeGreaterThan(0);

    await waitForSearchAfter(page, () => getSearchInput(page).fill('select api'));

    expect(await getResultsScrollTop(page)).toBe(0);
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

    await expect(getResultsArea(page).getByText('No results for “zzqqxxyy”')).toBeVisible();
  });

  test('should show page text that looks like markup as text', async ({ page }) => {
    await searchFor(page, 'p-button');

    await expect(getMatchRows(page).first()).toBeVisible();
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

    test('should show the results of a new category from the top', async ({ page }) => {
      await searchFor(page, 'button api');
      expect(await scrollResultsToEnd(page)).toBeGreaterThan(0);

      await getFilterTab(page, 'Components').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Components']);

      expect(await getResultsScrollTop(page)).toBe(0);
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

      await waitForSearchAfter(page, () => getSearchInput(page).fill('input'));
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);
      await expect(getSelectedFilterTabs(page)).toHaveText(['Patterns']);

      await page.keyboard.press('Escape');
      await expect(getSearchModal(page)).toBeHidden();
      await searchFor(page, 'form');

      await expect(getSelectedFilterTabs(page)).toHaveText(['All']);
      await expect.poll(async () => new Set(await getCategoryHeadings(page).allTextContents()).size).toBeGreaterThan(1);
    });

    test('should show a tab only for a category with results', async ({ page }) => {
      await searchFor(page, 'accordion');

      await expect(getFilterTab(page, 'Components')).toBeVisible();
      await expect(getFilterTab(page, 'Help')).toHaveCount(0);
    });

    test('should keep the chosen category and say No results when a new text has none in it', async ({ page }) => {
      await searchFor(page, 'form');
      await getFilterTab(page, 'Patterns').click();
      await expect(getCategoryHeadings(page)).toHaveText(['Patterns']);

      await getSearchInput(page).fill('skipLinkTarget');

      await expect(getResultsArea(page).getByText('No results for “skipLinkTarget”')).toBeVisible();
      await expect(getSelectedFilterTabs(page)).toHaveText(['Patterns']);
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
      await waitForSearchAfter(page, async () => {
        await input.pressSequentially('s');
        await input.press('Enter');
      });

      await expect(getSearchModal(page)).toBeVisible();
      await expect(page).toHaveURL(url);
    });

    test('should not open a row of the previous text on Enter at the end of the wait for the new text', async ({
      page,
    }) => {
      await searchFor(page, 'accordion');
      await watchResultClicks(page);
      // At the end of the wait the old rows are drawn again with the marks of the new text.
      // An observer presses Enter at that change, as no command can aim at a moment that short.
      await getResultsArea(page).evaluate((area) => {
        const input = document.querySelector('p-input-search')?.shadowRoot?.querySelector('input');
        const observer = new MutationObserver(() => {
          observer.disconnect();
          input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true }));
          (window as Window & { wasEnterPressed?: boolean }).wasEnterPressed = true;
        });
        observer.observe(area, { childList: true, subtree: true });
      });

      await getSearchInput(page).fill('pagination');
      await expect
        .poll(() => page.evaluate(() => (window as Window & { wasEnterPressed?: boolean }).wasEnterPressed))
        .toBe(true);

      expect(await wasResultClicked(page)).toBe(undefined);
      await expect(getTabRow(page, 'Pagination API')).toBeVisible();
    });

    test('should clear the text without opening a result on Enter on Clear', async ({ page }) => {
      await searchFor(page, 'button');
      await watchResultClicks(page);
      await page.getByRole('button', { name: 'Clear field' }).focus();

      await page.keyboard.press('Enter');

      await expect(getSearchInput(page)).toHaveValue('');
      expect(await wasResultClicked(page)).toBe(undefined);
      await expect(getSearchModal(page)).toBeVisible();
    });

    test('should do nothing on Enter without a result', async ({ page }) => {
      await openSearchModal(page);
      const input = getSearchInput(page);
      await input.fill('zzqqxxyy');
      await expect(getResultsArea(page).getByText('No results for “zzqqxxyy”')).toBeVisible();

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

    test('should pin the row of a tab while its matches scroll', async ({ page }) => {
      await searchFor(page, 'button');
      const { top: areaTop } = await getEdges(getResultsArea(page));

      // The matches of the first tab reach further down than this.
      await getResultsArea(page).evaluate((area) => {
        area.scrollTop = 80;
      });

      // The pinned box keeps 4 px above the row for its focus ring.
      const { top } = await getEdges(getTabRows(page).first());
      expect(top - areaTop).toBeCloseTo(4, 0);
    });

    test('should keep the focus ring of a match below the pinned row of its tab', async ({ page }) => {
      await searchFor(page, 'button');
      const match = getMatchRows(page).first();

      // Reached by key, as a row focused by script shows no ring.
      await getTabRows(page).first().focus();
      await page.keyboard.press('Tab');
      await expect(match).toBeFocused();

      const ring = await getRing(match);
      expect(ring).toBeGreaterThan(0);
      // The pinned box paints over what lies under it.
      const { bottom: pinnedBottom } = await getEdges(getTabRows(page).first().locator('xpath=..'));
      const { top } = await getEdges(match);
      expect(top - pinnedBottom).toBeGreaterThanOrEqual(ring);
    });

    test('should keep the focus ring of the last row inside the results area', async ({ page }) => {
      await searchFor(page, 'button');
      const lastRow = getRows(page).last();

      // Reached by key, as a row focused by script shows no ring.
      await getRows(page).nth(-2).focus();
      await page.keyboard.press('Tab');
      await expect(lastRow).toBeFocused();

      const ring = await getRing(lastRow);
      expect(ring).toBeGreaterThan(0);
      const { bottom: areaBottom } = await getEdges(getResultsArea(page));
      const { bottom } = await getEdges(lastRow);
      expect(areaBottom - bottom).toBeGreaterThanOrEqual(ring);
    });

    test('should keep the focus ring of the first recommended link inside the results area', async ({ page }) => {
      await openSearchModal(page);
      const firstLink = getResultsArea(page).getByRole('link').first();

      // Reached by key, as a link focused by script shows no ring.
      await page.keyboard.press('Tab');
      await expect(firstLink).toBeFocused();

      const ring = await getRing(firstLink);
      expect(ring).toBeGreaterThan(0);
      const { top: areaTop } = await getEdges(getResultsArea(page));
      const { top } = await getEdges(firstLink);
      expect(top - areaTop).toBeGreaterThanOrEqual(ring);
    });

    test('should leave the dialog nothing to scroll when only the results scroll', async ({ page }) => {
      await openSearchModal(page);
      // A typed tab name opens the matches of every page, so rows far down the list hold text for screen readers.
      await waitForSearchAfter(page, () => getSearchInput(page).fill('button api'));

      const scrollable = await page
        .locator('p-modal dialog > .scroller')
        .evaluate((scroller) => scroller.scrollHeight - scroller.clientHeight);

      expect(scrollable).toBe(0);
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
      await expect(getResultsArea(page).getByText('No results for “zzqqxxyy”')).toBeVisible();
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

    for (const [platform, shortcut] of [
      ['MacIntel', 'Meta+K'],
      ['Win32', 'Control+K'],
    ]) {
      test(`should name the shortcut ${shortcut} to screen readers on ${platform}`, async ({ page }) => {
        await page.addInitScript(
          (value) => Object.defineProperty(navigator, 'platform', { get: () => value }),
          platform
        );
        await page.reload();
        await page.evaluate(() => (window as any).componentsReady());

        await expect(getOpenSearchButton(page)).toHaveAttribute('aria-keyshortcuts', shortcut);
      });
    }

    test.describe('in a window 1280 px wide', () => {
      test.use({ viewport: { width: 1280, height: 900 } });

      test('should show the shortcut on the search button', async ({ page }) => {
        await expect(getOpenSearchButton(page)).toHaveText(/^Search\s*(⌘ K|Ctrl K)$/);
        await expect(getOpenSearchButton(page).locator('kbd')).toBeVisible();
        await expect(getOpenSearchButton(page)).toHaveAccessibleName('Search');
      });
    });

    test.describe('in a window 480 px wide', () => {
      test.use({ viewport: { width: 480, height: 900 } });

      test("should hide the search button's label and shortcut in a header narrower than 576 px", async ({ page }) => {
        await expect(getOpenSearchButton(page).getByText('Search', { exact: true })).toBeHidden();
        await expect(getOpenSearchButton(page).locator('kbd')).toBeHidden();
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

    test('should keep one search worker after failed loads of the index', async ({ page }) => {
      await page.route('**/pagefind/pagefind-entry.json*', (route) => route.abort());
      await openSearchModal(page);
      const input = getSearchInput(page);
      await input.fill('button');
      await expect(page.getByText('The search index is not available.')).toBeVisible();
      await waitForSearchAfter(page, () => input.fill('accordion'));
      await expect(page.getByText('The search index is not available.')).toBeVisible();

      await page.unroute('**/pagefind/pagefind-entry.json*');
      await input.fill('form');
      await expect(getRows(page).first()).toBeVisible();

      // Every load imports its own copy of Pagefind, and every copy starts a worker.
      await expect.poll(() => getSearchWorkers(page).length).toBe(1);
    });
  });
});
