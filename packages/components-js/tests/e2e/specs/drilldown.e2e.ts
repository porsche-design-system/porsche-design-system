import { type Locator, type Page } from '@playwright/test';
import type { Components } from '@porsche-design-system/components';
import { expect, test } from '@porsche-design-system/testing/playwright';
import {
  addEventListener,
  cancelFilePickerOfSlottedInput,
  getActiveElementClassNameInShadowRoot,
  getActiveElementId,
  getActiveElementProp,
  getActiveElementTagName,
  getActiveElementTagNameInShadowRoot,
  getAttribute,
  getElementStyle,
  getEventSummary,
  getHTMLAttributes,
  getLifecycleStatus,
  getProperty,
  setContentWithDesignSystem,
  setProperty,
  skipInBrowsers,
  waitForAnimationsFinished,
  waitForStencilLifecycle,
} from '../helpers';

const getHost = (page: Page) => page.locator('p-drilldown');
const getDrilldownDialog = (page: Page) => page.locator('p-drilldown dialog');
const getDrilldownDismissButton = (page: Page) => page.locator('p-drilldown p-button.dismiss-desktop');
const getDrilldownDialogVisibility = async (page: Page) =>
  await getElementStyle(getDrilldownDialog(page), 'visibility');
const getDrilldownItem = (page: Page, identifier: string) =>
  page.locator(`p-drilldown-item[identifier="${identifier}"] .button`);
const getDrilldownItemScroller = (page: Page, identifier: string) =>
  page.locator(`p-drilldown-item[identifier="${identifier}"] .scroller`);
const getBodyStyle = async (page: Page) => getAttribute(page.locator('body'), 'style');

const waitForFlyoutTransition = (page: Page) => waitForAnimationsFinished(getHost(page));

const initBasicDrilldown = (
  page: Page,
  drilldownProps: Components.PDrilldown,
  items?: {
    amount?: number;
    content?: string[];
  },
  other?: {
    markupBefore?: string;
    markupAfter?: string;
  }
): Promise<void> => {
  const { markupBefore = '', markupAfter = '' } = other || {};
  const { amount = 3, content = [] } = items || {};

  const drilldownItemContent = `
      <h3>Some heading</h3>
      <p-drilldown-link href="#some-anchor">Some anchor</p-drilldown-link>
      <p-drilldown-link href="#some-anchor">Some anchor</p-drilldown-link>
      <p-drilldown-link href="#some-anchor">Some anchor</p-drilldown-link>`;

  const flyoutMarkup = `
<p-drilldown ${getHTMLAttributes(drilldownProps)}>
  ${[...Array(amount)]
    .map(
      (_, i) =>
        `<p-drilldown-item identifier="item-${i + 1}" label="item-${i + 1}">${
          content[i] ? content[i] : drilldownItemContent
        }</p-drilldown-item>`
    )
    .join('\n')}
</p-drilldown>`;

  return setContentWithDesignSystem(page, [markupBefore, flyoutMarkup, markupAfter].filter(Boolean).join('\n'));
};

const openDrilldown = async (page: Page) => {
  await setProperty(getHost(page), 'open', true);
  await waitForStencilLifecycle(page);
};

const dismissDrilldown = async (page: Page) => {
  await setProperty(getHost(page), 'open', false);
  await waitForStencilLifecycle(page);
};

const addButtonsBeforeAndAfterFlyout = (page: Page) =>
  page.evaluate(() => {
    const buttonBefore = document.createElement('button');
    buttonBefore.innerText = 'Button Before';
    buttonBefore.id = 'btn-before';
    document.body.prepend(buttonBefore);

    const buttonAfter = document.createElement('button');
    buttonAfter.innerText = 'Button After';
    buttonAfter.id = 'btn-after';
    document.body.append(buttonAfter);
  });

const expectDismissButtonToBeFocused = async (page: Page, failMessage?: string) => {
  const host = getHost(page);
  expect(await getActiveElementTagNameInShadowRoot(host), failMessage).toBe('P-BUTTON');
  expect(await getActiveElementClassNameInShadowRoot(host), failMessage).toContain('dismiss');
};

test('should render and be visible when open', async ({ page }) => {
  await initBasicDrilldown(page, { open: true });
  expect(getDrilldownDialog(page)).not.toBeNull();
  expect(await getDrilldownDialogVisibility(page)).toBe('visible');
});

test('should not be visible when not open', async ({ page }) => {
  await initBasicDrilldown(page, { open: false });
  expect(await getDrilldownDialogVisibility(page)).toBe('hidden');
});

test('should be visible after opened', async ({ page }) => {
  await initBasicDrilldown(page, { open: false });
  const host = getHost(page);
  await setProperty(host, 'open', true);

  await waitForFlyoutTransition(page);

  expect(await getDrilldownDialogVisibility(page)).toBe('visible');
});

test.describe('update event', () => {
  let host: Locator;

  test.beforeEach(async ({ page }) => {
    await initBasicDrilldown(page, { open: true });
    host = getHost(page);
    await addEventListener(host, 'update');
  });

  test('should be emitted when clicking on a navigation-item', async ({ page }) => {
    expect((await getEventSummary(host, 'update')).counter, 'before activeIdentifier change').toBe(0);

    await getDrilldownItem(page, 'item-1').click();
    await waitForStencilLifecycle(page);

    expect((await getEventSummary(host, 'update')).counter, 'after activeIdentifier change').toBe(1);
    expect((await getEventSummary(host, 'update')).details, 'after activeIdentifier change').toEqual([
      { activeIdentifier: 'item-1' },
    ]);
  });

  skipInBrowsers(['webkit'], () => {
    test('should be emitted when pressing Enter on a navigation-item', async ({ page }) => {
      expect((await getEventSummary(host, 'update')).counter, 'before activeIdentifier change').toBe(0);

      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-ITEM');
      expect(await getActiveElementProp(page, 'identifier')).toBe('item-2');
      await page.keyboard.press('Enter');
      await waitForStencilLifecycle(page);

      expect((await getEventSummary(host, 'update')).counter, 'after activeIdentifier change').toBe(1);
      expect((await getEventSummary(host, 'update')).details, 'after activeIdentifier change').toEqual([
        { activeIdentifier: 'item-2' },
      ]);
    });
  });

  skipInBrowsers(['webkit'], () => {
    test('should be emitted when pressing Space on a navigation-item', async ({ page }) => {
      expect((await getEventSummary(host, 'update')).counter, 'before activeIdentifier change').toBe(0);

      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-ITEM');
      expect(await getActiveElementProp(page, 'identifier')).toBe('item-3');
      await page.keyboard.press('Space');
      await waitForStencilLifecycle(page);

      expect((await getEventSummary(host, 'update')).counter, 'after activeIdentifier change').toBe(1);
      expect((await getEventSummary(host, 'update')).details, 'after activeIdentifier change').toEqual([
        { activeIdentifier: 'item-3' },
      ]);
    });
  });

  test('should not bubble', async ({ page }) => {
    const body = page.locator('body');
    await addEventListener(body, 'update');

    expect((await getEventSummary(host, 'update')).counter).toBe(0);
    expect((await getEventSummary(body, 'update')).counter).toBe(0);

    await getDrilldownItem(page, 'item-1').click();
    await waitForStencilLifecycle(page);

    expect((await getEventSummary(host, 'update')).counter).toBe(1);
    expect((await getEventSummary(body, 'update')).counter).toBe(0);
  });
});

test.describe('dismiss event', () => {
  let host: Locator;

  test.beforeEach(async ({ page }) => {
    await initBasicDrilldown(page, { open: true });
    host = getHost(page);
    await addEventListener(host, 'dismiss');
  });

  test('should be emitted when clicking dismiss button', async ({ page }) => {
    const dismissBtn = getDrilldownDismissButton(page);

    await expect(dismissBtn).not.toHaveCount(0);
    expect(await getProperty(dismissBtn, 'type')).toBe('button');

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);

    await dismissBtn.click();
    await waitForStencilLifecycle(page);

    const { counter, details } = await getEventSummary(host, 'dismiss');
    expect(counter).toBe(1);
    expect(details).toEqual([{ reason: 'dismiss-button' }]);
  });

  test('should be emitted when pressing ESC', async ({ page }) => {
    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);

    await page.keyboard.press('Escape');
    await waitForStencilLifecycle(page);

    const { counter, details } = await getEventSummary(host, 'dismiss');
    expect(counter).toBe(1);
    expect(details).toEqual([{ reason: 'escape' }]);
  });

  test('should be emitted when clicking backdrop', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.mouse.move(799, 300);

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);

    await page.mouse.down();
    expect((await getEventSummary(host, 'dismiss')).counter, 'after mouse down').toBe(0);

    await page.mouse.up();
    const { counter, details } = await getEventSummary(host, 'dismiss');
    expect(counter, 'after mouse up').toBe(1);
    expect(details).toEqual([{ reason: 'backdrop' }]);
  });

  test('should not be emitted when clicking within dialog', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.mouse.move(5, 5);

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);

    await page.mouse.down();
    expect((await getEventSummary(host, 'dismiss')).counter, 'after mouse down').toBe(0);

    await page.mouse.up();
    expect((await getEventSummary(host, 'dismiss')).counter, 'after mouse up').toBe(0);
  });

  test('should not be emitted when the file picker of a slotted file input is cancelled', async ({ page }) => {
    await cancelFilePickerOfSlottedInput(page.locator('p-drilldown-item').first());
    await waitForStencilLifecycle(page);

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
  });

  test('should not bubble', async ({ page }) => {
    const body = page.locator('body');
    await addEventListener(body, 'dismiss');

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
    expect((await getEventSummary(body, 'dismiss')).counter).toBe(0);

    const dismissBtn = getDrilldownDismissButton(page);
    await dismissBtn.click();

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(1);
    expect((await getEventSummary(body, 'dismiss')).counter).toBe(0);
  });
});

test.describe('focus behavior', () => {
  skipInBrowsers(['webkit']);

  test('should focus dismiss button after open', async ({ page }) => {
    await initBasicDrilldown(page, { open: false });
    await openDrilldown(page);

    expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN');
    await expectDismissButtonToBeFocused(page);
  });

  test('should have correct focus order in level 1 when level 2 is closed', async ({ page }) => {
    await initBasicDrilldown(page, { open: false });
    await openDrilldown(page);

    await page.keyboard.press('Tab');
    expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-ITEM');
    expect(await getActiveElementProp(page, 'identifier')).toBe('item-1');

    await page.keyboard.press('Tab');
    expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-ITEM');
    expect(await getActiveElementProp(page, 'identifier')).toBe('item-2');
  });

  skipInBrowsers(['firefox'], () => {
    test('should have correct focus order when level 2 is open', async ({ page }) => {
      await initBasicDrilldown(page, { open: false, activeIdentifier: 'item-1' });
      await openDrilldown(page);

      await page.keyboard.press('Tab');

      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-ITEM');
      expect(await getActiveElementProp(page, 'identifier')).toBe('item-1');

      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-LINK');
    });
  });

  skipInBrowsers(['firefox'], () => {
    test('should have correct focus order when level 2 is opened', async ({ page }) => {
      await initBasicDrilldown(page, { open: false });
      const host = getHost(page);
      await openDrilldown(page);
      await waitForStencilLifecycle(page);

      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-ITEM');
      expect(await getActiveElementProp(page, 'identifier')).toBe('item-1');

      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-ITEM');
      expect(await getActiveElementProp(page, 'identifier')).toBe('item-2');

      await setProperty(host, 'activeIdentifier', 'item-2'); // Open second level
      await waitForStencilLifecycle(page);

      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-LINK');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-LINK');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-LINK');

      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN-ITEM');
      expect(await getActiveElementProp(page, 'identifier')).toBe('item-3');
    });
  });

  skipInBrowsers(['firefox'], () => {
    test('should not allow focusing element behind of flyout when pressing Tab', async ({ page }) => {
      await initBasicDrilldown(page, { open: false }, { amount: 0 });
      await addButtonsBeforeAndAfterFlyout(page);
      await openDrilldown(page);

      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN');
      await expectDismissButtonToBeFocused(page);
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('BODY');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN');
      await expectDismissButtonToBeFocused(page);
    });
  });

  skipInBrowsers(['firefox'], () => {
    test('should not allow focusing element behind of flyout when pressing Shift Tab', async ({ page }) => {
      await initBasicDrilldown(page, { open: false }, { amount: 0 });
      await addButtonsBeforeAndAfterFlyout(page);
      await openDrilldown(page);

      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN');
      await expectDismissButtonToBeFocused(page);
      await page.keyboard.down('Shift');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('BODY');
      await page.keyboard.down('Shift');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-DRILLDOWN');
      await expectDismissButtonToBeFocused(page);
    });
  });

  test('should focus last focused element after flyout is dismissed', async ({ page }) => {
    await initBasicDrilldown(page, { open: false }, {}, { markupBefore: '<button id="btn-open"></button>' });

    expect(await getDrilldownDialogVisibility(page), 'initial').toBe('hidden');
    expect(await getActiveElementTagName(page)).toBe('BODY');

    await page.evaluate(() => {
      const flyout: any = document.querySelector('p-drilldown');
      const btnOpen = document.getElementById('btn-open');
      if (!btnOpen) throw new Error('#btn-open not found');
      btnOpen.addEventListener('click', () => {
        flyout.open = true;
      });
      flyout.addEventListener('dismiss', () => {
        flyout.open = false;
      });
    });

    page.locator('#btn-open').click();
    await waitForStencilLifecycle(page);

    expect(await getDrilldownDialogVisibility(page)).toBe('visible');
    await expectDismissButtonToBeFocused(page);

    await page.keyboard.press('Escape');
    await waitForStencilLifecycle(page);

    expect(await getDrilldownDialogVisibility(page), 'after escape').toBe('hidden');
    expect(await getActiveElementId(page)).toBe('btn-open');
  });

  skipInBrowsers(['firefox'], () => {
    test('should not focus flyout content when not open', async ({ page }) => {
      await initBasicDrilldown(page, { open: false }, {});
      await addButtonsBeforeAndAfterFlyout(page);
      expect(await getActiveElementTagName(page)).toBe('BODY');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-before');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-after');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('BODY');
    });
  });

  test('should focus element after flyout when open accordion contains link but flyout is not open', async ({
    page,
  }) => {
    await initBasicDrilldown(
      page,
      { open: false },
      {
        content: [
          `<p-accordion heading="Some Heading" open="true">
  <a id="inside" href="#inside-flyout">Some anchor inside flyout</a>
</p-accordion>`,
        ],
      }
    );
    await addButtonsBeforeAndAfterFlyout(page);
    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('btn-before');
    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('btn-after');
  });
});

test.describe('scroll lock', () => {
  const bodyLockedStyle = 'overflow: hidden;';

  test('should prevent page from scrolling when open', async ({ page }) => {
    await initBasicDrilldown(page, { open: false });
    expect(await getBodyStyle(page)).toBe(null);

    await openDrilldown(page);
    expect(await getBodyStyle(page)).toBe(bodyLockedStyle);

    await setProperty(getHost(page), 'open', false);
    await waitForStencilLifecycle(page);
    expect(await getBodyStyle(page)).toBe('');
  });

  test('should prevent page from scrolling when initially open', async ({ page }) => {
    await initBasicDrilldown(page, { open: true });
    expect(await getBodyStyle(page)).toBe(bodyLockedStyle);
  });

  test('should remove overflow hidden from body if unmounted', async ({ page }) => {
    await initBasicDrilldown(page, { open: true });
    expect(await getBodyStyle(page)).toBe(bodyLockedStyle);

    await page.evaluate(() => {
      const drilldown = document.querySelector('p-drilldown');
      if (!drilldown) throw new Error('p-drilldown not found');
      drilldown.remove();
    });
    await waitForStencilLifecycle(page);

    expect(await getBodyStyle(page)).toBe('');
  });
});

test.describe('second level', () => {
  test('should have hidden second level when no activeIdentifier is set', async ({ page }) => {
    await initBasicDrilldown(page, { open: false });
    await openDrilldown(page);
    await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
    await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
    await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'none');
  });

  test('should have correct second level open when activeIdentifier is set', async ({ page }) => {
    await initBasicDrilldown(page, { open: false, activeIdentifier: 'item-2' });
    await openDrilldown(page);
    await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
    await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'grid');
    await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'none');
  });

  test('should open correct second level when setting activeIdentifier', async ({ page }) => {
    await initBasicDrilldown(page, { open: false });
    await openDrilldown(page);
    const host = getHost(page);
    await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
    await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
    await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'none');

    await setProperty(host, 'activeIdentifier', 'item-3');
    await waitForStencilLifecycle(page);

    await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
    await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
    await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'grid');
  });

  skipInBrowsers(['webkit'], () => {
    test('should change to correct second level open when activeIdentifier is changed', async ({ page }) => {
      await initBasicDrilldown(page, { open: false, activeIdentifier: 'item-2' });
      await openDrilldown(page);
      const host = getHost(page);
      await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'grid');
      await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'none');

      await setProperty(host, 'activeIdentifier', 'item-3');
      await waitForStencilLifecycle(page);

      await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'grid');
    });
  });

  skipInBrowsers(['webkit'], () => {
    test('should open second level of item when item is appended and activeIdentifier is set to this item', async ({
      page,
    }) => {
      await initBasicDrilldown(page, { open: true });
      const host = getHost(page);

      await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'none');
      await expect(getDrilldownItem(page, 'item-4')).toHaveCount(0);

      await host.evaluate((el) => {
        const newItem = document.createElement('p-drilldown-item');
        newItem.innerHTML = '<a href="#some-anchor">Some anchor</a>';
        newItem.setAttribute('identifier', 'item-4');
        el.appendChild(newItem);
      });

      const item4 = getDrilldownItem(page, 'item-4');
      expect(item4).toBeDefined();
      await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-4')).toHaveCSS('display', 'none');

      await setProperty(host, 'activeIdentifier', 'item-4');
      await waitForStencilLifecycle(page);
      await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-4')).toHaveCSS('display', 'grid');
    });
  });

  test.describe('with the active item removed', () => {
    test.use({
      expectedConsole: async ({ expectedConsole }, use) =>
        use([...expectedConsole, /Invalid value 'item-3' supplied to p-drilldown for property 'activeIdentifier'/]),
    });

    test('should close second level of active item when item is removed', async ({ page }) => {
      await initBasicDrilldown(page, { open: true, activeIdentifier: 'item-3' });
      const host = getHost(page);

      await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'grid');

      await host.evaluate((el) => {
        const lastElementChild = el.lastElementChild;
        if (!lastElementChild) throw new Error('no last element child');
        el.removeChild(lastElementChild);
      });
      await waitForStencilLifecycle(page);

      await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
      await expect(getDrilldownItem(page, 'item-3')).toHaveCount(0);
    });
  });

  test('should show second level of item added to a drilldown that mounted without items', async ({ page }) => {
    await initBasicDrilldown(page, { open: true }, { amount: 0 });
    const host = getHost(page);

    await expect(getDrilldownItem(page, 'item-1')).toHaveCount(0);

    await host.evaluate((el) => {
      const newItem = document.createElement('p-drilldown-item');
      newItem.innerHTML = '<a href="#some-anchor">Some anchor</a>';
      newItem.setAttribute('identifier', 'item-1');
      el.appendChild(newItem);
    });
    await waitForStencilLifecycle(page);

    await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');

    await setProperty(host, 'activeIdentifier', 'item-1');
    await waitForStencilLifecycle(page);

    await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'grid');
  });

  skipInBrowsers(['webkit'], () => {
    test.fixme('should show correct second level when drilldown-item with currently activeIdentifier is added', async ({
      page,
    }) => {
      await initBasicDrilldown(page, { open: true, activeIdentifier: 'item-4' });
      const host = getHost(page);
      await waitForStencilLifecycle(page);

      await host.evaluate((el) => {
        const newItem = document.createElement('p-drilldown-item');
        newItem.setAttribute('identifier', 'item-4');
        el.appendChild(newItem);
      });

      await waitForStencilLifecycle(page);
      await expect(getDrilldownItemScroller(page, 'item-1')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-2')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-3')).toHaveCSS('display', 'none');
      await expect(getDrilldownItemScroller(page, 'item-4')).toHaveCSS('display', 'grid');
    });
  });
});

test.describe('lifecycle', () => {
  test('should work without unnecessary round trips on init', async ({ page }) => {
    await initBasicDrilldown(page, { open: true });
    const status = await getLifecycleStatus(page);

    expect(status.componentDidLoad['p-drilldown'], 'componentDidLoad: p-drilldown').toBe(1);
    expect(status.componentDidLoad['p-drilldown-item'], 'componentDidLoad: p-drilldown-item').toBe(3);
    expect(status.componentDidLoad['p-drilldown-link'], 'componentDidLoad: p-drilldown-link').toBe(9);
    expect(status.componentDidLoad['p-button'], 'componentDidLoad: p-button').toBe(2); // 2 Dismiss buttons (mobile + desktop)
    expect(status.componentDidLoad['p-button-pure'], 'componentDidLoad: p-button-pure').toBe(7); // 3 cascade button + 3 item back buttons + 1 root back button
    expect(status.componentDidLoad['p-icon'], 'componentDidLoad: p-icon').toBe(9);

    expect(status.componentDidLoad.all, 'componentDidLoad: all').toBe(31);
    expect(status.componentDidUpdate.all, 'componentDidUpdate: all').toBe(0);
  });

  test('should work without unnecessary round trips after setting an activeIdentifier', async ({ page }) => {
    await initBasicDrilldown(page, { open: true });
    const host = getHost(page);

    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidLoad.all;
        },
        {
          message: 'componentDidLoad: all',
        }
      )
      .toBe(31);
    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate.all;
        },
        {
          message: 'componentDidUpdate: all',
        }
      )
      .toBe(0);

    await setProperty(host, 'activeIdentifier', 'item-1');
    await waitForStencilLifecycle(page);

    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate['p-drilldown'];
        },
        {
          message: 'componentDidUpdate: p-drilldown',
        }
      )
      .toBe(2);
    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate['p-drilldown-item'];
        },
        {
          message: 'componentDidUpdate: p-drilldown-item',
        }
      )
      .toBe(1);
    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate['p-drilldown-link'];
        },
        {
          message: 'componentDidUpdate: p-drilldown-link',
        }
      )
      .toBe(0);
    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate.all;
        },
        {
          message: 'componentDidUpdate: all',
        }
      )
      .toBe(4);
  });

  test('should work without unnecessary round trips after closing flyout', async ({ page }) => {
    await initBasicDrilldown(page, { open: true });

    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidLoad.all;
        },
        {
          message: 'componentDidLoad: all',
        }
      )
      .toBe(31);
    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate.all;
        },
        {
          message: 'componentDidUpdate: all',
        }
      )
      .toBe(0);

    await dismissDrilldown(page);

    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate['p-drilldown'];
        },
        {
          message: 'componentDidUpdate: p-drilldown',
        }
      )
      .toBe(1);
    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate['p-drilldown-item'];
        },
        {
          message: 'componentDidUpdate: p-drilldown-item',
        }
      )
      .toBe(0);
    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate.all;
        },
        {
          message: 'componentDidUpdate: all',
        }
      )
      .toBe(1);
  });
});

test.describe('active identifier set after initial render', () => {
  test('should show the level of the parent item when active-identifier changes to a nested item on desktop', async ({
    page,
  }) => {
    await setContentWithDesignSystem(
      page,
      `<p-drilldown open>
  <p-drilldown-item identifier="item-1" label="Item 1">
    <p-drilldown-item identifier="item-1-1" label="Item 1-1"></p-drilldown-item>
  </p-drilldown-item>
  <p-drilldown-item identifier="item-2" label="Item 2"></p-drilldown-item>
</p-drilldown>`
    );
    await expect(getDrilldownItem(page, 'item-2')).toBeVisible();

    await setProperty(getHost(page), 'activeIdentifier', 'item-1-1');
    await waitForStencilLifecycle(page);

    await expect(getDrilldownItem(page, 'item-2')).toBeHidden();
    await expect(getHost(page).locator('p-drilldown-item[identifier="item-1"]')).toHaveJSProperty('primary', true);
  });
});

test.describe('item identifier set after initial render', () => {
  // Frameworks like Angular can connect an item before its `identifier` binding is applied (#4743)
  const getItems = (page: Page) => page.locator('p-drilldown-item');

  test('should show the active level when the identifier of the matching item is set after initial render', async ({
    page,
  }) => {
    await setContentWithDesignSystem(
      page,
      `<p-drilldown open active-identifier="item-2">
  <p-drilldown-item identifier="item-1" label="Item 1"></p-drilldown-item>
  <p-drilldown-item label="Item 2"></p-drilldown-item>
</p-drilldown>`
    );
    const [, secondItem] = await getItems(page).all();

    await setProperty(secondItem, 'identifier', 'item-2');
    await waitForStencilLifecycle(page);

    await expect(secondItem).toHaveJSProperty('secondary', true);
  });

  test('should show the active nested level when the identifier of the matching item is set after initial render', async ({
    page,
  }) => {
    await setContentWithDesignSystem(
      page,
      `<p-drilldown open active-identifier="item-1-1">
  <p-drilldown-item identifier="item-1" label="Item 1">
    <p-drilldown-item label="Item 1-1"></p-drilldown-item>
  </p-drilldown-item>
</p-drilldown>`
    );
    const [parentItem, nestedItem] = await getItems(page).all();

    await setProperty(nestedItem, 'identifier', 'item-1-1');
    await waitForStencilLifecycle(page);

    await expect(parentItem).toHaveJSProperty('primary', true);
    await expect(nestedItem).toHaveJSProperty('secondary', true);
  });

  test('should not show any level when neither active-identifier nor item identifiers are set', async ({ page }) => {
    await setContentWithDesignSystem(
      page,
      `<p-drilldown open>
  <p-drilldown-item label="Item 1"></p-drilldown-item>
  <p-drilldown-item label="Item 2"></p-drilldown-item>
</p-drilldown>`
    );

    for (const item of await getItems(page).all()) {
      await expect(item).toHaveJSProperty('secondary', false);
    }
  });

  test.describe('with the identifier of the active item changed', () => {
    test.use({
      expectedConsole: async ({ expectedConsole }, use) =>
        use([...expectedConsole, /Invalid value 'item-2' supplied to p-drilldown for property 'activeIdentifier'/]),
    });

    test('should show the root level again when the identifier of the active item changes on mobile', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await setContentWithDesignSystem(
        page,
        `<p-drilldown open active-identifier="item-2">
  <p-drilldown-item identifier="item-1" label="Item 1"></p-drilldown-item>
  <p-drilldown-item identifier="item-2" label="Item 2"></p-drilldown-item>
</p-drilldown>`
      );
      const [firstItem, secondItem] = await getItems(page).all();
      const firstItemButton = firstItem.locator('.button');
      await expect(firstItemButton).toBeHidden();

      await setProperty(secondItem, 'identifier', 'item-x');
      await waitForStencilLifecycle(page);

      await expect(secondItem).toHaveJSProperty('secondary', false);
      await expect(firstItemButton).toBeVisible();
    });

    test('should hide the secondary drawer when the identifier of the active item changes on desktop', async ({
      page,
    }) => {
      await setContentWithDesignSystem(
        page,
        `<p-drilldown open active-identifier="item-2">
  <p-drilldown-item identifier="item-1" label="Item 1"></p-drilldown-item>
  <p-drilldown-item identifier="item-2" label="Item 2"></p-drilldown-item>
</p-drilldown>`
      );
      const drawer = page.locator('p-drilldown dialog > .drawer');
      const getDrawerWidth = () => drawer.evaluate((el) => el.getBoundingClientRect().width);
      const drawerWidthWithSecondary = await getDrawerWidth();

      await setProperty(getItems(page).nth(1), 'identifier', 'item-x');
      await waitForStencilLifecycle(page);

      await expect.poll(getDrawerWidth).toBeLessThan(drawerWidthWithSecondary);
    });
  });

  test('should keep the active level when active-identifier and the identifier of the matching item change together on mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await setContentWithDesignSystem(
      page,
      `<p-drilldown open active-identifier="item-1-1">
  <p-drilldown-item identifier="item-1" label="Item 1">
    <p-drilldown-item identifier="item-1-1" label="Item 1-1"></p-drilldown-item>
    <p-drilldown-item label="Item 1-2"></p-drilldown-item>
  </p-drilldown-item>
</p-drilldown>`
    );
    const [parentItem, , nestedItem] = await getItems(page).all();

    // e.g. an Angular change detection run applying `[activeIdentifier]` and `[identifier]` bindings in one go
    await page.evaluate(() => {
      const [, , item] = Array.from(document.querySelectorAll('p-drilldown-item'));
      (document.querySelector('p-drilldown') as HTMLPDrilldownElement).activeIdentifier = 'item-1-2';
      (item as HTMLPDrilldownItemElement).identifier = 'item-1-2';
    });
    await waitForStencilLifecycle(page);
    await waitForFlyoutTransition(page);

    await expect(nestedItem).toHaveJSProperty('secondary', true);
    await expect(parentItem).toHaveJSProperty('primary', true);
  });

  test('should not log an error when the identifier of the matching item is set after initial render', async ({
    page,
  }) => {
    await setContentWithDesignSystem(
      page,
      `<p-drilldown open active-identifier="item-2">
  <p-drilldown-item identifier="item-1" label="Item 1"></p-drilldown-item>
  <p-drilldown-item label="Item 2"></p-drilldown-item>
</p-drilldown>`
    );

    await setProperty(getItems(page).nth(1), 'identifier', 'item-2');
    await waitForStencilLifecycle(page);
  });

  test.describe('with an active-identifier that matches no item', () => {
    test.use({
      expectedConsole: async ({ expectedConsole }, use) =>
        use([...expectedConsole, /Invalid value 'item-3' supplied to p-drilldown for property 'activeIdentifier'/]),
    });

    test('should log an error when active-identifier matches no item after all identifiers are set', async ({
      page,
    }) => {
      await setContentWithDesignSystem(
        page,
        `<p-drilldown open active-identifier="item-3">
  <p-drilldown-item identifier="item-1" label="Item 1"></p-drilldown-item>
  <p-drilldown-item label="Item 2"></p-drilldown-item>
</p-drilldown>`
      );

      await setProperty(getItems(page).nth(1), 'identifier', 'item-2');
      await waitForStencilLifecycle(page);

      // console events can arrive after the lifecycle in WebKit
      await expect
        .poll(async () =>
          (await page.consoleMessages())
            .filter((message) => message.type() === 'error')
            .map((message) => message.text())
        )
        .toEqual([
          expect.stringContaining("Invalid value 'item-3' supplied to p-drilldown for property 'activeIdentifier'"),
        ]);
    });

    test('should log an error when an update that changes nothing is queued while the last identifier is set', async ({
      page,
    }) => {
      await setContentWithDesignSystem(
        page,
        `<p-drilldown open active-identifier="item-3">
  <p-drilldown-item identifier="item-1" label="Item 1"></p-drilldown-item>
  <p-drilldown-item label="Item 2"></p-drilldown-item>
</p-drilldown>`
      );
      const host = page.locator('p-drilldown');
      await setProperty(host, 'aria', { 'aria-label': 'Some label' });
      await waitForStencilLifecycle(page);

      // Stencil asks componentShouldUpdate when it gets to a queued update, and an equal value makes it return false.
      // The update the drilldown forces for the new identifier is queued at the same time and must not be lost with it.
      await page.evaluate(() => {
        const [, item] = Array.from(document.querySelectorAll('p-drilldown-item'));
        (document.querySelector('p-drilldown') as HTMLPDrilldownElement).aria = { 'aria-label': 'Some label' };
        (item as HTMLPDrilldownItemElement).identifier = 'item-2';
      });
      await waitForStencilLifecycle(page);

      await expect
        .poll(async () =>
          (await page.consoleMessages())
            .filter((message) => message.type() === 'error')
            .map((message) => message.text())
        )
        .toEqual([
          expect.stringContaining("Invalid value 'item-3' supplied to p-drilldown for property 'activeIdentifier'"),
        ]);
    });
  });
});
