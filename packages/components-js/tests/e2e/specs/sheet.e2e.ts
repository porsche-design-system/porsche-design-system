import { type Locator, type Page } from '@playwright/test';
import type { SelectedAriaAttributes, SheetAriaAttribute } from '@porsche-design-system/components';
import { assertDefined } from '@porsche-design-system/testing/assert-defined';
import { expect, test } from '@porsche-design-system/testing/playwright';
import {
  addEventListener,
  cancelFilePickerOfSlottedInput,
  getActiveElementClassNameInShadowRoot,
  getActiveElementId,
  getActiveElementTagName,
  getActiveElementTagNameInShadowRoot,
  getAttribute,
  getElementStyle,
  getEventSummary,
  getLifecycleStatus,
  setContentWithDesignSystem,
  setProperty,
  skipInBrowsers,
  waitForAnimationsFinished,
  waitForStencilLifecycle,
} from '../helpers';

const getHost = (page: Page) => page.locator('p-sheet');
const getHeader = (page: Page) => page.locator('p-sheet slot[name="header"]');
const getDialog = (page: Page) => page.locator('p-sheet dialog');
const getDismissButton = (page: Page) => page.locator('p-sheet .dismiss');
const waitForSheetTransition = (page: Page) => waitForAnimationsFinished(getHost(page));

const initBasicSheet = (
  page: Page,
  opts?: {
    isOpen?: boolean;
    content?: string;
    aria?: SelectedAriaAttributes<SheetAriaAttribute>;
    hasSlottedHeader?: boolean;
    disableCloseButton?: boolean;
    markupBefore?: string;
    markupAfter?: string;
  }
): Promise<void> => {
  const {
    isOpen = true,
    content = 'Some Content',
    hasSlottedHeader,
    // without an accessible name p-sheet logs a warning
    aria = hasSlottedHeader ? undefined : "{'aria-label': 'Some Heading'}",
    disableCloseButton,
    markupBefore,
    markupAfter,
  } = opts || {};

  const attributes = [isOpen && 'open', aria && `aria="${aria}"`, disableCloseButton && 'disable-close-button']
    .filter(Boolean)
    .join(' ');

  return setContentWithDesignSystem(
    page,
    `${markupBefore ? markupBefore : ''}<p-sheet ${attributes}>
  ${hasSlottedHeader ? '<div slot="header"><h2>Some Heading</h2><a href="#">some anchor</a></div>' : ''}
  ${content}
</p-sheet>${markupAfter ? markupAfter : ''}`
  );
};

const initAdvancedSheet = (page: Page): Promise<void> => {
  return setContentWithDesignSystem(
    page,
    `<p-sheet>
  <h2 slot="header">Some Heading</h2>
  Some Content
  <p-button id="btn-content-1">Content Button 1</p-button>
  <p-button id="btn-content-2">Content Button 2</p-button>

  <div>
    <p-button id="btn-footer-1">Footer Button 1</p-button>
    <p-button id="btn-footer-2">Footer Button 2</p-button>
  </div>
</p-sheet>`
  );
};

const openSheet = async (page: Page) => {
  await setProperty(getHost(page), 'open', true);
  await waitForStencilLifecycle(page);
};

const dismissSheet = async (page: Page) => {
  await setProperty(getHost(page), 'open', false);
  await waitForStencilLifecycle(page);
};

const getSheetVisibility = async (page: Page) => await getElementStyle(getDialog(page), 'visibility');

const addButtonsBeforeAndAfterSheet = (page: Page) =>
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
  expect(await getActiveElementTagNameInShadowRoot(host), failMessage).toBe('BUTTON');
  expect(await getActiveElementClassNameInShadowRoot(host), failMessage).toContain('dismiss');
};

const expectDialogAndThenDismissButtonToBeFocused = async (page: Page, _failMessage?: string) => {
  // In order to assure that its correct we press tab to assure the next element will be the dismiss button
  await expect(await getActiveElementTagName(page)).toBe('P-SHEET');
  await page.keyboard.press('Tab');
  await expectDismissButtonToBeFocused(page);
};

const waitForSlotChange = () => new Promise((resolve) => setTimeout(resolve));

test('should render and be visible when open', async ({ page }) => {
  await initBasicSheet(page);

  expect(getDialog(page)).not.toBeNull();
  expect(await getSheetVisibility(page)).toBe('visible');
});

test('should not be visible when not open', async ({ page }) => {
  await initBasicSheet(page, { isOpen: false });

  expect(await getSheetVisibility(page)).toBe('hidden');
});

// TODO: fails in CI while it works locally
skipInBrowsers(['webkit'], () => {
  test('should be visible after opened', async ({ page }) => {
    await initBasicSheet(page, { isOpen: false });
    const host = getHost(page);
    await setProperty(host, 'open', true);

    expect(await getSheetVisibility(page)).toBe('visible');
  });
});

test.describe('can be dismissed', () => {
  let host: Locator;

  test.beforeEach(async ({ page }) => {
    await initBasicSheet(page);
    host = getHost(page);
    await addEventListener(host, 'dismiss');
  });

  test('should be closable via x button', async ({ page }) => {
    const dismissBtn = getDismissButton(page);
    expect(dismissBtn).not.toBeNull();

    expect(await getAttribute(dismissBtn, 'type')).toBe('button');

    await dismissBtn.click();
    await waitForStencilLifecycle(page);

    const { counter, details } = await getEventSummary(host, 'dismiss');
    expect(counter).toBe(1);
    expect(details).toEqual([{ reason: 'dismiss-button' }]);
  });

  test('should be closable via esc key', async ({ page }) => {
    await page.keyboard.press('Escape');
    await waitForStencilLifecycle(page);

    const { counter, details } = await getEventSummary(host, 'dismiss');
    expect(counter).toBe(1);
    expect(details).toEqual([{ reason: 'escape' }]);
  });

  test('should be closable via backdrop', async ({ page }) => {
    await page.mouse.click(5, 5);

    const { counter, details } = await getEventSummary(host, 'dismiss');
    expect(counter, 'after mouse down').toBe(1);
    expect(details).toEqual([{ reason: 'backdrop' }]);
  });

  test('should not be dismissed if mousedown inside sheet', async ({ page }) => {
    const viewportSize = page.viewportSize();
    assertDefined(viewportSize);
    await page.mouse.move(viewportSize.width / 2, viewportSize.height - 1);
    await page.mouse.down();

    expect((await getEventSummary(host, 'dismiss')).counter, 'after mouse down').toBe(0);

    await page.mouse.up();

    expect((await getEventSummary(host, 'dismiss')).counter, 'after mouse up').toBe(0);
  });

  test('should not be dismissed if mousedown inside sheet and mouseup on backdrop (drag out)', async ({ page }) => {
    const viewportSize = page.viewportSize();
    assertDefined(viewportSize);
    await page.mouse.move(viewportSize.width / 2, viewportSize.height - 1);
    await page.mouse.down();

    expect((await getEventSummary(host, 'dismiss')).counter, 'after mouse down').toBe(0);

    await page.mouse.move(5, 5);
    await page.mouse.up();

    expect((await getEventSummary(host, 'dismiss')).counter, 'after mouse up on backdrop').toBe(0);
  });

  test('should not be dismissed if dismissButton is set to false and ESC is pressed', async ({ page }) => {
    const host = getHost(page);
    await setProperty(host, 'dismissButton', false);
    await page.keyboard.press('Escape');

    expect((await getEventSummary(host, 'dismiss')).counter, 'after escape press').toBe(0);
  });

  skipInBrowsers(['webkit'], () => {
    test('should not be closable via backdrop when disableBackdropClick is set', async ({ page }) => {
      const host = getHost(page);
      await setProperty(host, 'disableBackdropClick', true);
      await page.mouse.click(5, 5);

      expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
    });
  });

  test('should not be dismissed when the file picker of a slotted file input is cancelled', async ({ page }) => {
    await cancelFilePickerOfSlottedInput(host);
    await waitForStencilLifecycle(page);

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
  });

  test('should not bubble close event', async ({ page }) => {
    const body = page.locator('body');
    await addEventListener(body, 'dismiss');
    await page.mouse.click(5, 5);

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(1);
    expect((await getEventSummary(body, 'dismiss')).counter).toBe(0);
  });
});

skipInBrowsers(['firefox', 'webkit'], () => {
  test.describe('focus behavior', () => {
    test('should focus dismiss button after open', async ({ page }) => {
      await initAdvancedSheet(page);
      await openSheet(page);
      await expectDialogAndThenDismissButtonToBeFocused(page);
    });

    test('should focus dismiss button after open when there is no focusable content element', async ({ page }) => {
      await initBasicSheet(page, { isOpen: false });
      await openSheet(page);
      await expectDialogAndThenDismissButtonToBeFocused(page);
    });

    test('should focus dismiss button after open when there is a focusable content element', async ({ page }) => {
      await initBasicSheet(page, {
        isOpen: false,
        content: `<a href="https://porsche.com">Some link in content</a>`,
        aria: "{'aria-label': 'Some Heading'}",
      });
      await openSheet(page);
      await expectDialogAndThenDismissButtonToBeFocused(page);
    });

    test('should have correct focus order when there is a focusable content element and focusable slotted element in header', async ({
      page,
    }) => {
      await initBasicSheet(page, {
        isOpen: false,
        content: '<p-button>Some focusable button in content</p-button>',
        aria: "{'aria-label': 'Some Heading'}",
        hasSlottedHeader: true,
      });
      await openSheet(page);

      await expectDialogAndThenDismissButtonToBeFocused(page);
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('A'); // slotted header anchor
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('P-BUTTON'); // slotted content button
    });

    test('should not allow focusing element behind of sheet when pressing Tab', async ({ page }) => {
      await initBasicSheet(page, { isOpen: false, content: '<p-text>Some text content</p-text>' });
      await addButtonsBeforeAndAfterSheet(page);
      await openSheet(page);

      await expectDialogAndThenDismissButtonToBeFocused(page);

      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('BODY');

      await page.keyboard.press('Tab');
      await expectDismissButtonToBeFocused(page);
    });

    test('should not allow focusing element behind of sheet when pressing Shift Tab', async ({ page }) => {
      await initBasicSheet(page, { isOpen: false, content: '<p-text>Some text content</p-text>' });
      await addButtonsBeforeAndAfterSheet(page);
      await openSheet(page);

      await expectDialogAndThenDismissButtonToBeFocused(page);
      await page.keyboard.down('Shift');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('BODY');
      await page.keyboard.press('Tab');
      await expectDismissButtonToBeFocused(page);
    });

    test('should focus last focused element after sheet is dismissed', async ({ page }) => {
      await setContentWithDesignSystem(
        page,
        `
      <button id="btn-open"></button>
      <p-sheet id="sheet" aria="{'aria-label': 'Some Heading'}">
        Some Content
      </p-sheet>
      <script>
        const sheet = document.getElementById('sheet');
        document.getElementById('btn-open').addEventListener('click', () => {
          sheet.open = true;
        });
        sheet.addEventListener('dismiss', () => {
          sheet.open = false;
        });
      </script>`
      );

      expect(await getSheetVisibility(page), 'initial').toBe('hidden');
      expect(await getActiveElementTagName(page)).toBe('BODY');

      await page.locator('#btn-open').click();
      await waitForStencilLifecycle(page);

      expect(await getSheetVisibility(page)).toBe('visible');

      await page.keyboard.press('Escape');
      await waitForStencilLifecycle(page);
      await waitForSheetTransition(page);

      // transition delay for visibility

      expect(await getSheetVisibility(page), 'after escape').toBe('hidden');
      expect(await getActiveElementId(page)).toBe('btn-open');
    });

    test('should focus element after sheet when open accordion contains link but sheet is not open', async ({
      page,
    }) => {
      await initBasicSheet(page, {
        isOpen: false,
        content: `<p-accordion heading="Some Heading" open="true">
  <a id="inside" href="#inside-sheet">Some anchor inside sheet</a>
</p-accordion>`,
        markupBefore: '<a id="before" href="#before-sheet">Some anchor before sheet</a>',
        markupAfter: '<a id="after" href="#after-sheet">Some anchor after sheet</a>',
      });

      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page), 'after 1st tab').toBe('before');

      await page.keyboard.press('Tab');
      await page.waitForFunction(() => document.activeElement === document.querySelector('#after'));
      expect(await getActiveElementId(page), 'after 2nd tab').toBe('after');
    });

    test.describe('after content change', () => {
      test('should not allow focusing element behind of sheet', async ({ page }) => {
        await initAdvancedSheet(page);
        await addButtonsBeforeAndAfterSheet(page);
        await openSheet(page);
        await expectDialogAndThenDismissButtonToBeFocused(page, 'initially');

        await page.keyboard.press('Tab');
        expect(await getActiveElementTagName(page)).toBe('P-BUTTON');

        const host = getHost(page);
        await host.evaluate((el) => {
          el.innerHTML = '';
        });
        await waitForSlotChange();

        await page.keyboard.press('Tab');
        await expectDismissButtonToBeFocused(page, 'after content change 1st tab');

        await page.keyboard.press('Tab');
        expect(await getActiveElementTagName(page)).toBe('BODY');

        await page.keyboard.press('Tab');
        await expectDismissButtonToBeFocused(page, 'after content change 3rd tab');
      });

      test('should correctly focus dismiss button from appended focusable element', async ({ page }) => {
        await initAdvancedSheet(page);
        await openSheet(page);

        const host = getHost(page);
        await host.evaluate((el) => {
          const button = document.createElement('button');
          button.innerText = 'New Button';
          button.id = 'btn-new';
          el.append(button);
        });
        await waitForSlotChange();
        await expectDialogAndThenDismissButtonToBeFocused(page, 'after button appended');

        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        expect(await getActiveElementId(page)).toBe('btn-footer-2');

        await page.keyboard.press('Tab');
        expect(await getActiveElementId(page)).toBe('btn-new');

        await page.keyboard.press('Tab');
        expect(await getActiveElementTagName(page)).toBe('BODY');
      });
    });

    test.describe('with disable-dismiss-button', () => {
      const initSheetOpts = { isOpen: false, dismissButton: true };

      test('should focus p-sheet when there is no focusable element', async ({ page }) => {
        await initBasicSheet(page, initSheetOpts);
        await openSheet(page);
        await expect(await getActiveElementTagName(page)).toBe('P-SHEET');
      });

      test('should not focus element behind sheet if sheet has no focusable element', async ({ page }) => {
        await initBasicSheet(page, initSheetOpts);
        await addButtonsBeforeAndAfterSheet(page);
        await openSheet(page);
        await expect(await getActiveElementTagName(page)).toBe('P-SHEET');

        // TODO: why is second tab still 'P-SHEET'?
        await page.keyboard.press('Tab');
        expect(await getActiveElementTagName(page)).toBe('P-SHEET');

        await page.keyboard.press('Tab');
        expect(await getActiveElementTagName(page)).toBe('BODY');
      });

      const otherFocusableElement = '<button type="button">Another focusable element</button>';

      for (const tagName of [
        'p-button',
        'p-button-pure',
        'p-link',
        'p-link-pure',
        'p-switch',
        'p-accordion',
        'input',
        'textarea',
        'select',
        'button',
        'a',
      ]) {
        test(`should focus first focusable element: ${tagName}`, async ({ page }) => {
          const attributes = tagName.includes('link') || tagName === 'a' ? ' href="#"' : '';
          await initBasicSheet(page, {
            ...initSheetOpts,
            content:
              (tagName === 'input'
                ? `<${tagName} type="text" />`
                : `<${tagName}${attributes}>Some element</${tagName}>`) + otherFocusableElement,
          });
          await openSheet(page);
          await expect(await getActiveElementTagName(page)).toBe('P-SHEET');
          await page.keyboard.press('Tab');

          // TODO: why do we need to tab twice?
          await expect(await getActiveElementTagName(page)).toBe('P-SHEET');
          await page.keyboard.press('Tab');

          expect(await getActiveElementTagName(page)).toBe(tagName.toUpperCase());

          await page.keyboard.press('Tab');
          expect(await getActiveElementTagName(page)).toBe('BUTTON');

          await page.keyboard.press('Tab');
          expect(await getActiveElementTagName(page)).toBe('BODY');
        });
      }
    });
  });
});

skipInBrowsers(['firefox', 'webkit'], () => {
  test.describe('can be controlled via keyboard', () => {
    test('should cycle tab events within sheet', async ({ page }) => {
      await initAdvancedSheet(page);
      await openSheet(page);
      await expectDialogAndThenDismissButtonToBeFocused(page, 'initially');

      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-content-1');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-content-2');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-footer-1');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-footer-2');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('BODY');
    });

    test('should reverse cycle tab events within sheet', async ({ page }) => {
      await initAdvancedSheet(page);
      await openSheet(page);
      await expectDialogAndThenDismissButtonToBeFocused(page, 'after 1st tab');

      await page.keyboard.down('ShiftLeft');
      await page.keyboard.press('Tab');
      expect(await getActiveElementTagName(page)).toBe('BODY');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-footer-2');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-footer-1');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-content-2');
      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('btn-content-1');
      await page.keyboard.press('Tab');
      await expectDismissButtonToBeFocused(page, 'finally');
      await page.keyboard.up('ShiftLeft');
    });
  });
});

test('should open sheet at scroll top position zero when its content is scrollable', async ({ page }) => {
  await initBasicSheet(page, { isOpen: true, content: '<div style="height: 150vh;"></div>' });

  const host = getHost(page);
  const hostScrollTop = await host.evaluate((el) => el.scrollTop);

  expect(hostScrollTop).toBe(0);
});

test.describe('scroll lock', () => {
  test('should prevent page from scrolling when open', async ({ page }) => {
    await initBasicSheet(page, { isOpen: false });
    await expect(page.locator('body')).toHaveCSS('overflow', 'visible');

    await openSheet(page);
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');

    await setProperty(getHost(page), 'open', false);
    await waitForStencilLifecycle(page);
    await expect(page.locator('body')).toHaveCSS('overflow', 'visible');
  });

  test('should prevent page from scrolling when initially open', async ({ page }) => {
    await initBasicSheet(page, { isOpen: true });
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  });

  test('should remove overflow hidden from body if unmounted', async ({ page }) => {
    await initBasicSheet(page, { isOpen: true });
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');

    await page.evaluate(() => {
      const sheet = document.querySelector('p-sheet');
      if (!sheet) throw new Error('p-sheet not found');
      sheet.remove();
    });
    await waitForStencilLifecycle(page);

    await expect(page.locator('body')).toHaveCSS('overflow', 'visible');
  });
});

test.describe('lifecycle', () => {
  test('should work without unnecessary round trips on init', async ({ page }) => {
    await initBasicSheet(page);
    const status = await getLifecycleStatus(page);

    expect(status.componentDidLoad['p-sheet'], 'componentDidLoad: p-sheet').toBe(1);

    expect(status.componentDidLoad.all, 'componentDidLoad: all').toBe(1);
    expect(status.componentDidUpdate.all, 'componentDidUpdate: all').toBe(0);
  });

  test('should work without unnecessary round trips after state change', async ({ page }) => {
    await initBasicSheet(page);
    const host = getHost(page);

    await setProperty(host, 'open', false);
    await waitForStencilLifecycle(page);

    await expect
      .poll(
        async () => {
          const status = await getLifecycleStatus(page);
          return status.componentDidUpdate['p-sheet'];
        },
        {
          message: 'componentDidUpdate: p-sheet',
        }
      )
      .toBe(1);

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
      .toBe(1);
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

test.describe('slotted header', () => {
  test('should set slotted header', async ({ page }) => {
    await initBasicSheet(page, { hasSlottedHeader: true });
    const header = getHeader(page);
    expect(header).toBeDefined();
    // TODO: not sure, if this is really ideal?
    await expect(getDialog(page)).toHaveAttribute('aria-label', 'Some Headingsome anchor');
  });

  test('should use aria text from aria prop instead of slotted header', async ({ page }) => {
    await initBasicSheet(page, {
      hasSlottedHeader: true,
      aria: "{'aria-label': 'A slightly more detailed label'}",
    });

    await expect(getDialog(page)).toHaveAttribute('aria-label', 'A slightly more detailed label');
  });
});

test.describe('events', () => {
  // The motion events fire from a transitionend, which a 0s transition never fires.
  test.use({ motion: 'on' });
  skipInBrowsers(['firefox', 'webkit']);
  test('should call motionVisibleEnd event when opening transition is finished', async ({ page }) => {
    await initBasicSheet(page, { isOpen: false });
    const host = getHost(page);
    await waitForStencilLifecycle(page);
    await addEventListener(host, 'motionVisibleEnd');
    await addEventListener(host, 'motionHiddenEnd');

    expect((await getEventSummary(host, 'motionVisibleEnd')).counter).toBe(0);
    expect((await getEventSummary(host, 'motionHiddenEnd')).counter).toBe(0);

    await openSheet(page);
    await waitForSheetTransition(page);

    expect((await getEventSummary(host, 'motionVisibleEnd')).counter).toBe(1);
    expect((await getEventSummary(host, 'motionHiddenEnd')).counter).toBe(0);
  });
  test('should call motionHiddenEnd event when closing transition is finished', async ({ page }) => {
    await initBasicSheet(page, { isOpen: true });
    const host = getHost(page);
    await waitForStencilLifecycle(page);
    await addEventListener(host, 'motionVisibleEnd');
    await addEventListener(host, 'motionHiddenEnd');

    expect((await getEventSummary(host, 'motionVisibleEnd')).counter).toBe(0);
    expect((await getEventSummary(host, 'motionHiddenEnd')).counter).toBe(0);

    await dismissSheet(page);
    await waitForSheetTransition(page);

    expect((await getEventSummary(host, 'motionVisibleEnd')).counter).toBe(0);
    expect((await getEventSummary(host, 'motionHiddenEnd')).counter).toBe(1);
  });
});

test.describe('swipe handle', () => {
  const getSheetPanel = (page: Page) => page.locator('p-sheet .sheet');
  const getSwipeHandle = (page: Page) => page.locator('p-sheet .swipe-handle');

  const enableSwipeHandle = async (
    page: Page,
    dismissButton = true,
    content = '<div style="height: 240px">Some Content</div>'
  ) => {
    await initBasicSheet(page, { content });
    const host = getHost(page);
    await setProperty(host, 'swipeHandle', true);
    await setProperty(host, 'dismissButton', dismissButton);
    await waitForStencilLifecycle(page);
    await addEventListener(host, 'dismiss');
    return host;
  };

  const snapBackWithLayoutWhileDisplaced = async (page: Page) => {
    const handleBox = await getSwipeHandle(page).boundingBox();
    if (!handleBox) {
      throw new Error('swipe handle has no box');
    }
    const hx = handleBox.x + handleBox.width / 2;
    const hy = handleBox.y + handleBox.height / 2;
    await page.mouse.move(hx, hy);
    await page.mouse.down();
    await page.mouse.move(hx, hy + 16, { steps: 4 });
    // Any layout does, e.g. a consumer that renders the slotted content again or a viewport that changes its size.
    await page.locator('p-sheet > div').evaluate((content: HTMLElement) => {
      content.style.paddingBottom = '1px';
      return content.offsetHeight;
    });
    await page.mouse.up();
    await waitForStencilLifecycle(page);
    await waitForSheetTransition(page);
  };

  const scrollAndGetGapBelowSheet = async (page: Page) => {
    const scrollTop = await page.locator('p-sheet .scroller').evaluate((scroller: HTMLElement) => {
      scroller.scrollTo(0, 100);
      return scroller.scrollTop;
    });
    const sheetBox = await getSheetPanel(page).boundingBox();
    const dialogBox = await getDialog(page).boundingBox();
    assertDefined(sheetBox);
    assertDefined(dialogBox);
    return { scrollTop, gap: Math.round(dialogBox.y + dialogBox.height - (sheetBox.y + sheetBox.height)) };
  };

  test('should close when the swipe handle is clicked', async ({ page }) => {
    const host = await enableSwipeHandle(page);
    await getSwipeHandle(page).click();
    await waitForStencilLifecycle(page);

    const summary = await getEventSummary(host, 'dismiss');
    expect(summary.counter).toBe(1);
    expect(summary.details).toEqual([{ reason: 'dismiss-button' }]);
  });

  test('should keep the handle out of the tab order and the accessibility tree while the dismiss button is shown and use it as the close control otherwise', async ({
    page,
  }) => {
    const host = await enableSwipeHandle(page, false);
    const handle = getSwipeHandle(page);
    await expect(handle).not.toHaveAttribute('tabindex');
    await expect(handle).not.toHaveAttribute('aria-hidden');
    await expect(page.getByRole('button', { name: 'Dismiss sheet' })).toHaveCount(1);

    await handle.focus();
    await page.keyboard.press('Enter');
    await waitForStencilLifecycle(page);
    expect((await getEventSummary(host, 'dismiss')).details).toEqual([{ reason: 'dismiss-button' }]);

    await setProperty(host, 'open', true);
    await setProperty(host, 'dismissButton', true);
    await waitForStencilLifecycle(page);
    await expect(handle).toHaveAttribute('tabindex', '-1');
    await expect(handle).toHaveAttribute('aria-hidden', 'true');
    await expect(page.getByRole('button', { name: 'Dismiss sheet' })).toHaveCount(1);
  });

  test('should close with Escape when the dismiss button is hidden and the swipe handle is shown', async ({ page }) => {
    const host = await enableSwipeHandle(page, false);
    await page.keyboard.press('Escape');
    await waitForStencilLifecycle(page);

    expect((await getEventSummary(host, 'dismiss')).details).toEqual([{ reason: 'escape' }]);
  });

  test('should dismiss with reason swipe when dragging the swipe handle with a mouse, but not when dragging the sheet content', async ({
    page,
  }) => {
    const host = await enableSwipeHandle(page);

    // Dragging on the sheet body with a mouse must NOT trigger swipe (keeps text selection intact)
    const panelBox = await getSheetPanel(page).boundingBox();
    if (!panelBox) {
      throw new Error('sheet panel has no box');
    }
    await page.mouse.move(panelBox.x + panelBox.width / 2, panelBox.y + 120);
    await page.mouse.down();
    await page.mouse.move(panelBox.x + panelBox.width / 2, panelBox.y + 340, { steps: 5 });
    await page.mouse.up();
    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);

    // Dragging from the swipe handle with a mouse scrubs the backdrop and emits { reason: 'swipe' } (no extra 'dismiss-button' click)
    const handleBox = await getSwipeHandle(page).boundingBox();
    if (!handleBox) {
      throw new Error('swipe handle has no box');
    }
    const hx = handleBox.x + handleBox.width / 2;
    const hy = handleBox.y + handleBox.height / 2;
    await page.mouse.move(hx, hy);
    await page.mouse.down();
    await page.mouse.move(hx, hy + 220, { steps: 5 });

    const background = await page
      .locator('p-sheet dialog')
      .evaluate((dialog: HTMLElement) => dialog.style.backgroundColor);
    expect(background).toContain('color-mix');

    await page.mouse.up();
    await waitForStencilLifecycle(page);

    const summary = await getEventSummary(host, 'dismiss');
    expect(summary.counter).toBe(1);
    expect(summary.details).toEqual([{ reason: 'swipe' }]);
  });

  test('should snap back when a mouse drag on the swipe handle is too short', async ({ page }) => {
    const host = await enableSwipeHandle(page);
    const handleBox = await getSwipeHandle(page).boundingBox();
    if (!handleBox) {
      throw new Error('swipe handle has no box');
    }
    const hx = handleBox.x + handleBox.width / 2;
    const hy = handleBox.y + handleBox.height / 2;
    await page.mouse.move(hx, hy);
    await page.mouse.down();
    await page.mouse.move(hx, hy + 14, { steps: 4 });
    await page.mouse.up();
    await waitForStencilLifecycle(page);

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
    await expect(page.locator('p-sheet dialog')).toHaveJSProperty('style.backgroundColor', '');
    await expect(getSheetPanel(page)).toHaveJSProperty('style.transform', '');
  });

  // WebKit keeps the scrollable overflow of a layout that ran while the sheet was displaced, see `sheet-utils.ts`.
  test('should stay on the bottom edge after a snap-back during which the content was laid out', async ({ page }) => {
    const host = await enableSwipeHandle(page);
    await snapBackWithLayoutWhileDisplaced(page);

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
    expect(await scrollAndGetGapBelowSheet(page)).toEqual({ scrollTop: 0, gap: 0 });
  });

  test('should not close when the swipe handle is dragged upwards or sideways with a mouse', async ({ page }) => {
    const host = await enableSwipeHandle(page);
    const handleBox = await getSwipeHandle(page).boundingBox();
    if (!handleBox) {
      throw new Error('swipe handle has no box');
    }
    const hx = handleBox.x + handleBox.width / 2;
    const hy = handleBox.y + handleBox.height / 2;

    for (const [dx, dy] of [
      [0, -40],
      [40, 0],
    ]) {
      await page.mouse.move(hx, hy);
      await page.mouse.down();
      await page.mouse.move(hx + dx, hy + dy, { steps: 4 });
      await page.mouse.up();
    }
    await waitForStencilLifecycle(page);

    expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
  });

  test.describe('with motion', () => {
    // The glide-out ends on a transitionend, which a 0s transition never fires.
    test.use({ motion: 'on' });

    test('should drop the glide-out transform of a swipe dismiss once the sheet is closed, so the next open starts from the closed offset', async ({
      page,
    }) => {
      const host = await enableSwipeHandle(page);
      await waitForSheetTransition(page);
      await host.evaluate((el: HTMLElement & { open: boolean }) => {
        el.addEventListener('dismiss', () => {
          el.open = false;
        });
      });
      const handleBox = await getSwipeHandle(page).boundingBox();
      if (!handleBox) {
        throw new Error('swipe handle has no box');
      }
      const hx = handleBox.x + handleBox.width / 2;
      const hy = handleBox.y + handleBox.height / 2;
      await page.mouse.move(hx, hy);
      await page.mouse.down();
      await page.mouse.move(hx, hy + 220, { steps: 5 });
      await page.mouse.up();
      await waitForStencilLifecycle(page);
      await waitForSheetTransition(page);

      expect((await getEventSummary(host, 'dismiss')).details).toEqual([{ reason: 'swipe' }]);
      await expect(host).toHaveJSProperty('open', false);
      await expect(getSheetPanel(page)).toHaveJSProperty('style.transform', '');
    });

    test('should stay on the bottom edge after a snap-back transition during which the content was laid out', async ({
      page,
    }) => {
      const host = await enableSwipeHandle(page);
      await waitForSheetTransition(page);
      await snapBackWithLayoutWhileDisplaced(page);

      expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
      expect(await scrollAndGetGapBelowSheet(page)).toEqual({ scrollTop: 0, gap: 0 });
    });

    test('should not emit motionVisibleEnd again when the backdrop transitions back after a snap-back', async ({
      page,
    }) => {
      const host = await enableSwipeHandle(page);
      await waitForSheetTransition(page);
      await addEventListener(host, 'motionVisibleEnd');
      const handleBox = await getSwipeHandle(page).boundingBox();
      if (!handleBox) {
        throw new Error('swipe handle has no box');
      }
      const hx = handleBox.x + handleBox.width / 2;
      const hy = handleBox.y + handleBox.height / 2;
      await page.mouse.move(hx, hy);
      await page.mouse.down();
      await page.mouse.move(hx, hy + 16, { steps: 4 });
      await page.mouse.up();
      await waitForSheetTransition(page);

      await expect(page.locator('p-sheet dialog')).toHaveJSProperty('style.backgroundColor', '');
      expect((await getEventSummary(host, 'motionVisibleEnd')).counter).toBe(0);

      await setProperty(host, 'open', false);
      await waitForStencilLifecycle(page);
      await setProperty(host, 'open', true);
      await waitForStencilLifecycle(page);
      await waitForSheetTransition(page);
      expect((await getEventSummary(host, 'motionVisibleEnd')).counter).toBe(1);
    });
  });

  skipInBrowsers(['firefox', 'webkit'], () => {
    test.describe('touch swipe (CDP)', () => {
      const dragSheet = async (page: Page, distance: number) => {
        const box = await getSheetPanel(page).boundingBox();
        if (!box) {
          throw new Error('sheet panel has no box');
        }
        const x = box.x + box.width / 2;
        const y = box.y + Math.min(48, box.height / 2);
        const session = await page.context().newCDPSession(page);
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + distance }] });
        return {
          session,
          release: () => session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
        };
      };

      test.describe('with motion', () => {
        // motionHiddenEnd fires from a transitionend, which a 0s transition never fires.
        test.use({ motion: 'on' });

        test('should fade the backdrop while dragging, dismiss on a downward swipe, and still emit motionHiddenEnd', async ({
          page,
        }) => {
          const host = await enableSwipeHandle(page, false);
          await addEventListener(host, 'motionHiddenEnd');
          const drag = await dragSheet(page, 220);
          const background = await page
            .locator('p-sheet dialog')
            .evaluate((dialog: HTMLElement) => dialog.style.backgroundColor);

          expect(background).toContain('color-mix');
          await drag.release();
          await waitForStencilLifecycle(page);

          expect((await getEventSummary(host, 'dismiss')).details).toEqual([{ reason: 'swipe' }]);

          await dismissSheet(page);
          await waitForSheetTransition(page);
          expect((await getEventSummary(host, 'motionHiddenEnd')).counter).toBe(1);
        });
      });

      test('should snap the sheet and the backdrop back when the drag is too short', async ({ page }) => {
        const host = await enableSwipeHandle(page);
        const drag = await dragSheet(page, 12);
        await drag.release();
        await waitForStencilLifecycle(page);

        expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
        await expect(page.locator('p-sheet dialog')).toHaveJSProperty('style.backgroundColor', '');
        await expect(getSheetPanel(page)).toHaveJSProperty('style.transform', '');
      });

      test('should not dismiss while the content is scrolled or immediately after scrolling', async ({ page }) => {
        const host = await enableSwipeHandle(page, true, '<div style="height: 200vh">Some Content</div>');
        await page.locator('p-sheet .scroller').evaluate((scroller: HTMLElement) => {
          scroller.scrollTop = 80;
        });
        const scrolled = await dragSheet(page, 220);
        await scrolled.release();
        expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);

        await page.locator('p-sheet .scroller').evaluate((scroller: HTMLElement) => {
          scroller.scrollTop = 0;
          scroller.dispatchEvent(new Event('scroll'));
        });
        const locked = await dragSheet(page, 220);
        await locked.release();
        expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
      });

      test('should leave a two-finger gesture such as pinch zoom to the browser', async ({ page }) => {
        const host = await enableSwipeHandle(page);
        const box = await getSheetPanel(page).boundingBox();
        if (!box) {
          throw new Error('sheet panel has no box');
        }
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        const pinch = (distance: number) => [
          { x: x - 40, y: y + distance, id: 0 },
          { x: x + 40, y: y - distance, id: 1 },
        ];
        const session = await page.context().newCDPSession(page);
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pinch(0) });
        for (const distance of [10, 30, 60, 90]) {
          await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pinch(distance) });
        }

        await expect(getSheetPanel(page)).toHaveJSProperty('style.transform', '');
        await expect(page.locator('p-sheet dialog')).toHaveJSProperty('style.backgroundColor', '');

        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await waitForStencilLifecycle(page);
        expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
      });

      test('should not dismiss when swipeHandle is not set', async ({ page }) => {
        await initBasicSheet(page, { content: '<div style="height: 240px">Some Content</div>' });
        const host = getHost(page);
        await addEventListener(host, 'dismiss');
        const drag = await dragSheet(page, 220);
        await drag.release();

        expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);
      });

      test('should snap back when the dismiss event is ignored and reset after the next open', async ({ page }) => {
        const host = await enableSwipeHandle(page);
        const drag = await dragSheet(page, 220);
        await drag.release();
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))))
        );

        await expect(getSheetPanel(page)).toHaveJSProperty('style.transform', '');
        await expect(page.locator('p-sheet dialog')).toHaveJSProperty('style.backgroundColor', '');

        const closing = await dragSheet(page, 220);
        await closing.release();
        await setProperty(host, 'open', false);
        await waitForStencilLifecycle(page);
        await setProperty(host, 'open', true);
        await waitForStencilLifecycle(page);

        await expect(getSheetPanel(page)).toHaveJSProperty('style.transform', '');
        await expect(page.locator('p-sheet dialog')).toHaveJSProperty('style.backgroundColor', '');
      });

      test('should not start a touch swipe from interactive controls inside the sheet, while still allowing touch drag on the swipe handle', async ({
        page,
      }) => {
        const host = await enableSwipeHandle(
          page,
          true,
          '<p-textarea label="Comment"></p-textarea><p-button type="button">Submit</p-button>'
        );
        const session = await page.context().newCDPSession(page);

        const touchDragFrom = async (selector: string, distance: number) => {
          const box = await page.locator(selector).boundingBox();
          if (!box) {
            throw new Error(`${selector} has no box`);
          }
          const x = box.x + box.width / 2;
          const y = box.y + box.height / 2;
          await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + distance }] });
          await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        };

        await touchDragFrom('p-textarea textarea', 220);
        expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);

        await touchDragFrom('p-button', 220);
        expect((await getEventSummary(host, 'dismiss')).counter).toBe(0);

        await touchDragFrom('p-sheet .swipe-handle', 220);
        await waitForStencilLifecycle(page);
        expect((await getEventSummary(host, 'dismiss')).details).toEqual([{ reason: 'swipe' }]);
      });
    });
  });
});
