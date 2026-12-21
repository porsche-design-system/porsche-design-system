import type { BrowserContext, Page } from '@playwright/test';
import { expect, test } from '@porsche-design-system/testing/playwright';
import {
  getOldLoaderScriptForPrefixes,
  setContentWithDesignSystem,
  setProperty,
  skipInBrowsers,
  sleep,
  waitForStencilLifecycle,
} from '../helpers';

const tagNames = ['p-modal', 'p-flyout', 'p-sheet', 'p-drilldown'] as const;
type DialogTagName = (typeof tagNames)[number];

const getOuter = (page: Page) => page.locator('#outer');
const getInner = (page: Page) => page.locator('#inner');
const getBody = (page: Page) => page.locator('body');

const getMarkup = (tagName: DialogTagName, id: string, content = ''): string => {
  switch (tagName) {
    case 'p-drilldown':
      // the items of a drilldown are hidden until they are active, so the other dialog is placed next to it
      return `<p-drilldown id="${id}">
  <p-drilldown-item identifier="item-1" label="item-1">
    <p-drilldown-link href="#some-anchor">Some anchor</p-drilldown-link>
  </p-drilldown-item>
</p-drilldown>
${content}`;
    case 'p-flyout':
      return `<p-flyout id="${id}">Some Content ${content}</p-flyout>`;
    default:
      // without an accessible name p-modal and p-sheet log a warning
      return `<${tagName} id="${id}" aria="{'aria-label': 'Some Heading'}">Some Content ${content}</${tagName}>`;
  }
};

const initDialogs = (page: Page, outer: DialogTagName, inner: DialogTagName): Promise<void> =>
  setContentWithDesignSystem(page, getMarkup(outer, 'outer', getMarkup(inner, 'inner')));

const setOpen = async (page: Page, id: 'outer' | 'inner', open: boolean): Promise<void> => {
  await setProperty(page.locator(`#${id}`), 'open', open);
  await waitForStencilLifecycle(page);
};

for (const outer of tagNames) {
  for (const inner of tagNames) {
    test.describe(`${inner} within ${outer}`, () => {
      test('should keep the page locked until the last dialog is closed', async ({ page }) => {
        await initDialogs(page, outer, inner);
        await expect(getBody(page)).toHaveCSS('overflow', 'visible');

        await setOpen(page, 'outer', true);
        await setOpen(page, 'inner', true);
        await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

        await setOpen(page, 'inner', false);
        await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

        await setOpen(page, 'outer', false);
        await expect(getBody(page)).toHaveCSS('overflow', 'visible');
      });

      test('should keep the page locked when the closed dialog is removed', async ({ page }) => {
        await initDialogs(page, outer, inner);
        await setOpen(page, 'outer', true);
        await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

        await getInner(page).evaluate((el) => el.remove());
        await waitForStencilLifecycle(page);
        await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

        await setOpen(page, 'outer', false);
        await expect(getBody(page)).toHaveCSS('overflow', 'visible');
      });
    });
  }
}

test('should keep the page locked when a closed dialog renders again', async ({ page }) => {
  await initDialogs(page, 'p-flyout', 'p-modal');
  await setOpen(page, 'outer', true);
  await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

  // p-modal renders again when its children change
  await getInner(page).evaluate((el) => el.append(document.createElement('p')));
  await waitForStencilLifecycle(page);
  await expect(getBody(page)).toHaveCSS('overflow', 'hidden');
});

test('should unlock the page when an open dialog is removed while another one is closed', async ({ page }) => {
  await initDialogs(page, 'p-flyout', 'p-modal');
  await setOpen(page, 'outer', true);
  await setOpen(page, 'inner', true);
  await setOpen(page, 'inner', false);
  await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

  await getOuter(page).evaluate((el) => el.remove());
  await waitForStencilLifecycle(page);
  await expect(getBody(page)).toHaveCSS('overflow', 'visible');
});

test.describe('lock by an adopted stylesheet', () => {
  test('should leave the inline style of the body as it is', async ({ page }) => {
    await initDialogs(page, 'p-flyout', 'p-modal');
    await getBody(page).evaluate((el) => {
      el.style.overflow = 'scroll';
    });

    await setOpen(page, 'outer', true);
    await expect(getBody(page)).toHaveCSS('overflow', 'hidden');
    await expect(getBody(page)).toHaveAttribute('style', 'overflow: scroll;');

    await setOpen(page, 'outer', false);
    await expect(getBody(page)).toHaveCSS('overflow', 'scroll');
    await expect(getBody(page)).toHaveAttribute('style', 'overflow: scroll;');
  });

  test('should keep the page locked when an older version resets the inline overflow of the body', async ({ page }) => {
    await initDialogs(page, 'p-flyout', 'p-modal');
    await setOpen(page, 'outer', true);

    // what a dialog of a version up to 4.12.0 does when it opens and closes
    await getBody(page).evaluate((el) => {
      el.style.overflow = 'hidden';
      el.style.overflow = '';
    });
    await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

    await setOpen(page, 'outer', false);
    await expect(getBody(page)).toHaveCSS('overflow', 'visible');
  });

  test('should lock a page whose stylesheet sets the overflow of the body with a higher specificity', async ({
    page,
  }) => {
    await setContentWithDesignSystem(page, getMarkup('p-flyout', 'outer'), {
      injectIntoHead: '<style>html body { overflow: auto; }</style>',
    });
    await expect(getBody(page)).toHaveCSS('overflow', 'auto');

    await setOpen(page, 'outer', true);
    await expect(getBody(page)).toHaveCSS('overflow', 'hidden');
  });
});

// v3.7.0 locks the page as every version up to 4.12.0 does, with the inline style `overflow: hidden` on the body
test.describe('with a dialog of v3.7.0 on the page', () => {
  test.use({
    expectedConsole: async ({ expectedConsole }, use) =>
      use([
        ...expectedConsole,
        /Multiple different versions detected!/,
        /\[Porsche Design System v3\.7\.0\] The Porsche Design System is used without using the getFontLinks\(\) partial/,
      ]),
  });

  const getOld = (page: Page) => page.locator('#old');
  const getNew = (page: Page) => page.locator('#new');

  const initDialogsOfTwoVersions = async (page: Page, context: BrowserContext): Promise<void> => {
    // the local CDN only serves this build: what it does not have belongs to v3.7.0 and comes from production
    await context.route('https://cdn.ui.porsche.com/porsche-design-system/**', async (route) => {
      const localUrl = route.request().url().replace('https://cdn.ui.porsche.com', 'http://localhost:3001');
      const localResponse = await route.fetch({ url: localUrl }).catch(() => undefined);
      return localResponse?.ok() ? route.fulfill({ response: localResponse }) : route.continue();
    });

    await setContentWithDesignSystem(
      page,
      `<p-flyout id="new">Some Content</p-flyout>
<old-p-modal id="old" heading="Some Heading">Some Content</old-p-modal>
${getOldLoaderScriptForPrefixes(['old'])}`,
      {
        withoutWaitForComponentsReady: true,
        // v3.7.0 throws without the styles of its getInitialStyles() partial
        injectIntoHead: '<style data-pds-initial-styles></style>',
      }
    );
    await expect(getOld(page)).toHaveClass(/hydrated/);
    await expect(getNew(page)).toHaveClass(/hydrated/);
  };

  const setOpenOfNew = async (page: Page, open: boolean): Promise<void> => {
    await setProperty(getNew(page), 'open', open);
    await waitForStencilLifecycle(page);
  };

  // the lifecycle of v3.7.0 is not tracked, so wait for what it does to the inline style of the body
  const setOpenOfOld = async (page: Page, open: boolean): Promise<void> => {
    await setProperty(getOld(page), 'open', open);
    await expect(getBody(page)).toHaveAttribute('style', open ? /overflow: hidden/ : /^(?!.*overflow)/);
  };

  test('should keep the page locked when the dialog of v3.7.0 is closed while a dialog of this version is open', async ({
    page,
    context,
  }) => {
    await initDialogsOfTwoVersions(page, context);
    await setOpenOfOld(page, true);
    await setOpenOfNew(page, true);
    await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

    await setOpenOfOld(page, false);
    await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

    await setOpenOfNew(page, false);
    await expect(getBody(page)).toHaveCSS('overflow', 'visible');
  });

  test('should keep the page locked when a dialog of this version is closed while the dialog of v3.7.0 is open', async ({
    page,
    context,
  }) => {
    await initDialogsOfTwoVersions(page, context);
    await setOpenOfNew(page, true);
    await setOpenOfOld(page, true);
    await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

    await setOpenOfNew(page, false);
    await expect(getBody(page)).toHaveCSS('overflow', 'hidden');

    await setOpenOfOld(page, false);
    await expect(getBody(page)).toHaveCSS('overflow', 'visible');
  });
});

// `overscroll-behavior` on the dialog is a second line of defence, e.g. where the lock of the body does not hold.
// Firefox and WebKit do not apply it to a scroll container whose content does not overflow, so the wheel reaches the
// page there.
skipInBrowsers(['firefox', 'webkit'], () => {
  test('should not pass the wheel on the backdrop of a flyout on to the page when the body is not locked', async ({
    page,
  }) => {
    await setContentWithDesignSystem(page, `<div style="height: 300vh"></div>${getMarkup('p-flyout', 'outer')}`);
    await setOpen(page, 'outer', true);
    await page.evaluate(() => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        (sheet) => ![...sheet.cssRules].some((rule) => rule.cssText.includes('overflow: hidden'))
      );
    });
    await expect(getBody(page)).toHaveCSS('overflow', 'visible');

    await page.mouse.move(40, 300); // on the backdrop, the flyout is at the end
    await page.mouse.wheel(0, 400);
    await sleep(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // the same wheel does scroll the page without `overscroll-behavior` on the dialog
    await page.locator('#outer dialog').evaluate((el: HTMLElement) => {
      el.style.overscrollBehavior = 'auto';
    });
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });
});
