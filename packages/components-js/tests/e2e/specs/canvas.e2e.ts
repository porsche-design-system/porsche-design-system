import type { Page } from '@playwright/test';
import { addEventListener, expect, getEventSummary, test } from '@porsche-design-system/testing/playwright';
import { getLifecycleStatus, setContentWithDesignSystem, setProperty, waitForStencilLifecycle } from '../helpers';

// WebKit on Linux renders no frame for seconds once the header's backdrop-filter layers appear: the first two frames
// are that late. Stencil updates with an animation frame, so without waiting for them here the first update of a test
// would start that late, which the timeout of an assertion does not cover.
const setCanvasContent = async (page: Page, content: string): Promise<void> => {
  await setContentWithDesignSystem(page, content);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0;
        const onFrame = (): void => {
          frames++;
          if (frames < 3) {
            requestAnimationFrame(onFrame);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(onFrame);
      })
  );
};

const initCanvas = async (page: Page): Promise<void> => {
  await setCanvasContent(page, `<p-canvas><span slot="title">App name</span></p-canvas>`);
};

const getHost = (page: Page) => page.locator('p-canvas');
const getHeader = (page: Page) => getHost(page).locator('.header');
const getMain = (page: Page) => getHost(page).locator('.main');
const getFooter = (page: Page) => getHost(page).locator('.footer');
const getSidebarStart = (page: Page) => getHost(page).locator('.sidebar--start');
const getSidebarEnd = (page: Page) => getHost(page).locator('.sidebar--end');
const getScrim = (page: Page) => getHost(page).locator('.scrim');
const getSidebarStartToggle = (page: Page) => getHeader(page).locator('p-button button');
const getSidebarStartButton = (page: Page) => getSidebarStart(page).locator('p-button button');
const getSidebarEndButton = (page: Page) => getSidebarEnd(page).locator('p-button button');
const getSettingsButton = (page: Page) => page.locator('#settings button');

// A canvas whose sidebars are controlled like an application does it.
const initControlledCanvas = async (
  page: Page,
  { sidebarStartOpen = false, sidebarEndOpen = false }: { sidebarStartOpen?: boolean; sidebarEndOpen?: boolean } = {}
): Promise<void> => {
  await setCanvasContent(
    page,
    `<p-canvas sidebar-start-open="${sidebarStartOpen}" sidebar-end-open="${sidebarEndOpen}">
      <p-button slot="header-end" id="settings">Settings</p-button>
      <p-button>Page</p-button>
      <div slot="sidebar-start">
        <p-select name="some-name" label="Some label">
          <p-select-option value="a">Option A</p-select-option>
          <p-select-option value="b">Option B</p-select-option>
        </p-select>
        <p-popover>Some popover content</p-popover>
      </div>
      <div slot="sidebar-end">
        <p-button>Sidebar End</p-button>
      </div>
      <p-button slot="footer">Footer</p-button>
    </p-canvas>`
  );
  const host = getHost(page);
  await host.evaluate((el: HTMLElement & { sidebarStartOpen: boolean; sidebarEndOpen: boolean }) => {
    el.addEventListener('sidebarStartUpdate', (e) => {
      el.sidebarStartOpen = (e as CustomEvent<{ open: boolean }>).detail.open;
    });
    el.addEventListener('sidebarEndDismiss', () => {
      el.sidebarEndOpen = false;
    });
    document.querySelector('#settings')?.addEventListener('click', () => {
      el.sidebarEndOpen = true;
    });
  });
  await addEventListener(host, 'sidebarStartUpdate');
  await addEventListener(host, 'sidebarEndDismiss');
};

// Records the widest visible part of each sidebar over the frames in which the action changes the viewport width.
const getMaxVisibleSidebarWidths = async (
  page: Page,
  action: () => Promise<unknown>
): Promise<{ start: number; end: number }> => {
  // The recording starts first, because the frame that follows the action already belongs to a transition.
  const recording = await getHost(page).evaluateHandle((host) => {
    const shadowRoot = host.shadowRoot;
    if (!shadowRoot) throw new Error('shadow root not found');
    const [sidebarStart, sidebarEnd] = shadowRoot.querySelectorAll('.sidebar');
    const initialWidth = window.innerWidth;
    const max = { start: 0, end: 0 };
    let framesAfterResize = 0;

    return {
      result: new Promise<{ start: number; end: number }>((resolve) => {
        const onFrame = (): void => {
          max.start = Math.max(max.start, sidebarStart.getBoundingClientRect().right);
          max.end = Math.max(max.end, window.innerWidth - sidebarEnd.getBoundingClientRect().left);
          if (window.innerWidth !== initialWidth) {
            framesAfterResize++;
          }
          // 30 frames cover the 250 ms of the transition
          if (framesAfterResize < 30) {
            requestAnimationFrame(onFrame);
          } else {
            resolve(max);
          }
        };
        onFrame();
      }),
    };
  });
  try {
    await action();
    return await recording.evaluate(({ result }) => result);
  } finally {
    await recording.dispose();
  }
};

// Counts the transitions that run on what the canvas renders itself: the root, the header, the footer and the scrim.
// When the layout switches, Chrome and Safari start the transition of the root before the canvas hears of the switch.
// The canvas cancels it before it is painted, so a transition that is cancelled does not count.
const recordTransitions = async (page: Page): Promise<void> => {
  await getHost(page).evaluate((host) => {
    const counter = window as unknown as { canvasTransitions: number };
    counter.canvasTransitions = 0;
    for (const [type, change] of [
      ['transitionrun', 1],
      ['transitioncancel', -1],
    ] as const) {
      host.shadowRoot?.addEventListener(type, (e) => {
        if ((e.target as Element).matches('.root,.header,.footer,.scrim')) {
          counter.canvasTransitions += change;
        }
      });
    }
  });
};

// A transition reports that it runs or is cancelled with the frame after the one that renders the update.
const getTransitions = (page: Page): Promise<number> =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => resolve((window as unknown as { canvasTransitions: number }).canvasTransitions))
        )
      )
  );

// WebKit on Linux reports a cancelled transition a frame late, and its frames can take a second.
const expectNoTransitions = async (page: Page): Promise<void> => {
  await expect.poll(() => getTransitions(page)).toBe(0);
};

// Records how much of the start sidebar is in view in each frame in which the action changes the viewport width.
const getVisibleSidebarStartWidths = async (page: Page, action: () => Promise<unknown>): Promise<number[]> => {
  const recording = await getHost(page).evaluateHandle((host) => {
    const sidebarStart = host.shadowRoot?.querySelector('.sidebar');
    if (!sidebarStart) throw new Error('sidebar not found');
    const initialWidth = window.innerWidth;
    const widths: number[] = [];
    let framesAfterResize = 0;

    return {
      result: new Promise<number[]>((resolve) => {
        const onFrame = (): void => {
          widths.push(Math.max(0, Math.round(sidebarStart.getBoundingClientRect().right)));
          if (window.innerWidth !== initialWidth) {
            framesAfterResize++;
          }
          // 30 frames cover the 250 ms of the transition
          if (framesAfterResize < 30) {
            requestAnimationFrame(onFrame);
          } else {
            resolve(widths);
          }
        };
        onFrame();
      }),
    };
  });
  try {
    await action();
    return await recording.evaluate(({ result }) => result);
  } finally {
    await recording.dispose();
  }
};

test.describe('layout switch at breakpoint m', () => {
  test.use({ motion: 'on' });

  for (const [from, to] of [
    [900, 1100],
    [1100, 900],
  ]) {
    test(`should keep closed sidebars out of view when the viewport changes from ${from}px to ${to}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: from, height: 600 });
      await setCanvasContent(
        page,
        `<p-canvas>
          <div slot="sidebar-start">Sidebar Start</div>
          <div slot="sidebar-end">Sidebar End</div>
        </p-canvas>`
      );

      const maxVisibleSidebarWidths = await getMaxVisibleSidebarWidths(page, () =>
        page.setViewportSize({ width: to, height: 600 })
      );

      expect(maxVisibleSidebarWidths).toEqual({ start: 0, end: 0 });
    });
  }

  test('should keep a closed end sidebar out of view when the viewport grows with the start sidebar open', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await setCanvasContent(
      page,
      `<p-canvas sidebar-start-open="true">
        <div slot="sidebar-start">Sidebar Start</div>
        <div slot="sidebar-end">Sidebar End</div>
      </p-canvas>`
    );

    const maxVisibleSidebarWidths = await getMaxVisibleSidebarWidths(page, () =>
      page.setViewportSize({ width: 1100, height: 600 })
    );

    expect(maxVisibleSidebarWidths.end).toBe(0);
  });

  test('should keep closed sidebars out of view when the viewport changes after the user has closed a sidebar', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await initControlledCanvas(page);
    await recordTransitions(page);

    // the toggle opens the sidebar and Escape closes it, both animated
    await getSidebarStartToggle(page).click();
    await expect(getSidebarStart(page)).not.toHaveAttribute('inert');
    await page.keyboard.press('Escape');
    await expect(getSidebarStart(page)).toHaveAttribute('inert');
    expect(await getTransitions(page)).toBeGreaterThan(0);
    await expect(getSidebarStart(page)).not.toBeInViewport();

    const maxVisibleSidebarWidths = await getMaxVisibleSidebarWidths(page, () =>
      page.setViewportSize({ width: 1100, height: 600 })
    );

    expect(maxVisibleSidebarWidths).toEqual({ start: 0, end: 0 });
  });
});

test.describe('animation of a sidebar that opens or closes', () => {
  test.use({ motion: 'on' });

  for (const width of [999, 1000]) {
    test(`should animate a sidebar that the user opens and closes at a viewport width of ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 600 });
      await initControlledCanvas(page);
      await recordTransitions(page);

      await getSidebarStartToggle(page).click();
      await expect(getSidebarStart(page)).not.toHaveAttribute('inert');
      const transitionsOfOpening = await getTransitions(page);
      expect(transitionsOfOpening).toBeGreaterThan(0);

      await getSidebarStartButton(page).click();
      await expect(getSidebarStart(page)).toHaveAttribute('inert');
      expect(await getTransitions(page)).toBeGreaterThan(transitionsOfOpening);
    });

    test(`should not animate a sidebar that the application opens and closes on its own at a viewport width of ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 600 });
      await initControlledCanvas(page);
      await recordTransitions(page);

      await setProperty(getHost(page), 'sidebarStartOpen', true);
      await expect(getSidebarStart(page)).not.toHaveAttribute('inert');
      await setProperty(getHost(page), 'sidebarEndOpen', true);
      await expect(getSidebarEnd(page)).not.toHaveAttribute('inert');
      await setProperty(getHost(page), 'sidebarStartOpen', false);
      await expect(getSidebarStart(page)).toHaveAttribute('inert');

      await expectNoTransitions(page);
    });
  }

  test('should keep the animation of a sidebar running when the canvas updates for another reason', async ({
    page,
  }) => {
    await initControlledCanvas(page);
    await recordTransitions(page);

    await getSidebarStartToggle(page).click();
    await expect(getSidebarStart(page)).not.toHaveAttribute('inert');
    await setProperty(getHost(page), 'background', 'surface');
    await waitForStencilLifecycle(page);

    // a transition that is cancelled does not count
    expect(await getTransitions(page)).toBeGreaterThan(0);
  });

  test('should animate the sidebar that a control of the application opens', async ({ page }) => {
    await initControlledCanvas(page);
    await recordTransitions(page);

    await getSettingsButton(page).click();
    await expect(getSidebarEnd(page)).not.toHaveAttribute('inert');

    expect(await getTransitions(page)).toBeGreaterThan(0);
  });

  test('should not animate a sidebar that the application opens and closes with the layout', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 600 });
    await initControlledCanvas(page, { sidebarStartOpen: true });
    await recordTransitions(page);
    // as an application does that has the navigation open from breakpoint m on
    await getHost(page).evaluate((host: HTMLElement & { sidebarStartOpen: boolean }) => {
      const mediaQueryList = window.matchMedia('(min-width: 1000px)');
      mediaQueryList.addEventListener('change', () => {
        host.sidebarStartOpen = mediaQueryList.matches;
      });
    });

    await page.setViewportSize({ width: 900, height: 600 });
    await expect(getSidebarStart(page)).toHaveAttribute('inert');
    await expect(getSidebarStart(page)).not.toBeInViewport();
    await expectNoTransitions(page);

    await page.setViewportSize({ width: 1100, height: 600 });
    await expect(getSidebarStart(page)).not.toHaveAttribute('inert');
    await expect(getSidebarStart(page)).toBeInViewport({ ratio: 1 });
    await expectNoTransitions(page);
  });

  test('should not animate a sidebar that the application closes with the layout after the user has opened it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 600 });
    await initControlledCanvas(page);
    await getHost(page).evaluate((host: HTMLElement & { sidebarStartOpen: boolean }) => {
      const mediaQueryList = window.matchMedia('(min-width: 1000px)');
      mediaQueryList.addEventListener('change', () => {
        host.sidebarStartOpen = mediaQueryList.matches;
      });
    });
    await getSidebarStartToggle(page).click();
    await expect(getSidebarStart(page)).toBeInViewport({ ratio: 1 });
    const sidebarWidth = (await getSidebarStart(page).boundingBox())?.width;

    // The transitions do not tell here: Chrome and Safari start the one of the root before the canvas hears of the
    // switch, and it is cancelled or over before the sidebar closes. A sidebar that slides out is partly in view.
    const visibleSidebarWidths = await getVisibleSidebarStartWidths(page, () =>
      page.setViewportSize({ width: 900, height: 600 })
    );

    await expect(getSidebarStart(page)).toHaveAttribute('inert');
    expect(visibleSidebarWidths.filter((width) => width !== 0 && width !== sidebarWidth)).toEqual([]);
    expect(visibleSidebarWidths.at(-1)).toBe(0);
  });
});

test.describe('sidebar that pushes the page aside below breakpoint m', () => {
  test.use({ viewport: { width: 999, height: 600 } });

  test('should make the page inert and dim it while the start sidebar is open', async ({ page }) => {
    await initControlledCanvas(page);
    for (const part of [getHeader(page), getMain(page), getFooter(page)]) {
      await expect(part).not.toHaveAttribute('inert');
    }
    await expect(getScrim(page)).toBeHidden();

    await setProperty(getHost(page), 'sidebarStartOpen', true);

    for (const part of [getHeader(page), getMain(page), getFooter(page)]) {
      await expect(part).toHaveAttribute('inert');
    }
    await expect(getSidebarStart(page)).not.toHaveAttribute('inert');
    await expect(getScrim(page)).toBeVisible();
  });

  test('should show the end sidebar only and make the start sidebar inert while both are open', async ({ page }) => {
    await initControlledCanvas(page, { sidebarStartOpen: true, sidebarEndOpen: true });

    for (const part of [getHeader(page), getMain(page), getFooter(page), getSidebarStart(page)]) {
      await expect(part).toHaveAttribute('inert');
    }
    await expect(getSidebarEnd(page)).not.toHaveAttribute('inert');
    await expect(getSidebarEnd(page)).toBeInViewport();
    await expect(getSidebarStart(page)).not.toBeInViewport();
  });

  test('should leave the page operable from breakpoint m on', async ({ page }) => {
    await initControlledCanvas(page, { sidebarStartOpen: true, sidebarEndOpen: true });

    await page.setViewportSize({ width: 1000, height: 600 });

    for (const part of [getHeader(page), getMain(page), getFooter(page), getSidebarStart(page), getSidebarEnd(page)]) {
      await expect(part).not.toHaveAttribute('inert');
    }
    await expect(getScrim(page)).toBeHidden();
  });

  test('should close the start sidebar on click on the dimmed page', async ({ page }) => {
    await initControlledCanvas(page, { sidebarStartOpen: true });

    await getScrim(page).click();

    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).details).toEqual([{ open: false }]);
    await expect(getMain(page)).not.toHaveAttribute('inert');
    await expect(getScrim(page)).toBeHidden();
  });

  test('should close the end sidebar on click on the dimmed page', async ({ page }) => {
    await initControlledCanvas(page, { sidebarEndOpen: true });

    await page.mouse.click(100, 300); // the part of the page that is left in view at the start side

    expect((await getEventSummary(getHost(page), 'sidebarEndDismiss')).counter).toBe(1);
    await expect(getMain(page)).not.toHaveAttribute('inert');
  });

  test('should move the focus to the toggle of the start sidebar and back to the one in the header when Escape closes it', async ({
    page,
  }) => {
    await initControlledCanvas(page);

    await getSidebarStartToggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(getSidebarStartButton(page)).toBeFocused();

    await page.keyboard.press('Escape');
    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).details).toEqual([
      { open: true },
      { open: false },
    ]);
    await expect(getSidebarStartToggle(page)).toBeFocused();
  });

  test('should move the focus to the close button of the end sidebar and back to what opened it when Escape closes it', async ({
    page,
  }) => {
    await initControlledCanvas(page);

    await getSettingsButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(getSidebarEndButton(page)).toBeFocused();

    await page.keyboard.press('Escape');
    expect((await getEventSummary(getHost(page), 'sidebarEndDismiss')).counter).toBe(1);
    await expect(getSettingsButton(page)).toBeFocused();
  });

  test('should close the sidebar on Escape while nothing is focused', async ({ page }) => {
    await initControlledCanvas(page, { sidebarStartOpen: true });

    await page.keyboard.press('Escape');

    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).details).toEqual([{ open: false }]);
  });

  test('should leave Escape to an open select in the sidebar', async ({ page }) => {
    await initControlledCanvas(page, { sidebarStartOpen: true });
    const selectButton = page.locator('p-select button').first();
    const listbox = page.locator('p-select [role="listbox"]');

    await selectButton.focus();
    await page.keyboard.press('Enter');
    await expect(listbox).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(listbox).toBeHidden();
    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).counter).toBe(0);

    await page.keyboard.press('Escape');
    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).details).toEqual([{ open: false }]);
  });

  test('should leave Escape to an open popover in the sidebar', async ({ page }) => {
    await initControlledCanvas(page, { sidebarStartOpen: true });
    const popoverButton = page.locator('p-popover button').first();
    const popover = page.locator('p-popover [popover]');

    await popoverButton.focus();
    await page.keyboard.press('Enter');
    await expect(popover).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).counter).toBe(0);

    await page.keyboard.press('Escape');
    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).details).toEqual([{ open: false }]);
  });

  test('should not close the sidebar on Escape in the desktop layout', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 600 });
    await initControlledCanvas(page, { sidebarStartOpen: true });

    await page.locator('p-select button').first().focus();
    await page.keyboard.press('Escape');
    await getHost(page).click({ position: { x: 600, y: 300 } });

    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).counter).toBe(0);
  });
});

test.describe('focus of a sidebar that a control of the header opens', () => {
  test('should move to the toggle of the start sidebar and back to the one in the header when it closes', async ({
    page,
  }) => {
    await initControlledCanvas(page);

    await getSidebarStartToggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(getSidebarStartButton(page)).toBeFocused();
    await expect(getMain(page)).not.toHaveAttribute('inert');

    await page.keyboard.press('Enter');
    await expect(getSidebarStartToggle(page)).toBeFocused();
    expect((await getEventSummary(getHost(page), 'sidebarStartUpdate')).details).toEqual([
      { open: true },
      { open: false },
    ]);
  });

  test('should move to the close button of the end sidebar and back to the control when it closes', async ({
    page,
  }) => {
    await initControlledCanvas(page);

    await getSettingsButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(getSidebarEndButton(page)).toBeFocused();
    await expect(getMain(page)).not.toHaveAttribute('inert');

    await page.keyboard.press('Enter');
    await expect(getSettingsButton(page)).toBeFocused();
    expect((await getEventSummary(getHost(page), 'sidebarEndDismiss')).counter).toBe(1);
  });

  test('should move to the toggle of the start sidebar that opens while its toggle in the header has the focus', async ({
    page,
  }) => {
    await initControlledCanvas(page);
    await getSidebarStartToggle(page).focus();

    // as an application does that opens the sidebar from breakpoint m on
    await setProperty(getHost(page), 'sidebarStartOpen', true);

    await expect(getSidebarStartButton(page)).toBeFocused();
  });

  test('should stay where it is when a sidebar opens that no control of the header has opened', async ({ page }) => {
    await initControlledCanvas(page);
    const settingsButton = getSettingsButton(page);
    await settingsButton.focus();

    await setProperty(getHost(page), 'sidebarEndOpen', true);
    await waitForStencilLifecycle(page);
    await setProperty(getHost(page), 'sidebarStartOpen', true);
    await waitForStencilLifecycle(page);

    await expect(getSidebarEnd(page)).not.toHaveAttribute('inert');
    await expect(getSidebarStart(page)).not.toHaveAttribute('inert');
    await expect(settingsButton).toBeFocused();
  });

  test('should stay where it is when the focus has left the control of the header meanwhile', async ({ page }) => {
    await initControlledCanvas(page);
    const pageButton = page.locator('p-canvas > p-button:not([slot]) button');
    // a control that does something else than to open a sidebar
    await page.evaluate(() => {
      const control = document.createElement('p-button');
      control.id = 'other';
      control.slot = 'header-end';
      control.textContent = 'Other';
      document.querySelector('p-canvas')?.append(control);
    });
    const otherButton = page.locator('#other button');
    await otherButton.focus();
    await page.keyboard.press('Enter');
    await pageButton.focus();
    await otherButton.focus();

    await setProperty(getHost(page), 'sidebarEndOpen', true);
    await waitForStencilLifecycle(page);

    await expect(getSidebarEnd(page)).not.toHaveAttribute('inert');
    await expect(otherButton).toBeFocused();
  });
});

test.describe('focus of a sidebar that closes', () => {
  const initCanvasWithOpenSidebars = async (page: Page): Promise<void> => {
    await setCanvasContent(
      page,
      `<p-canvas sidebar-start-open="true" sidebar-end-open="true">
        <p-button id="page">Page</p-button>
        <div slot="sidebar-start">
          <p-button id="start">Sidebar Start</p-button>
        </div>
        <div slot="sidebar-end">
          <p-button id="end">Sidebar End</p-button>
        </div>
      </p-canvas>`
    );
  };

  test('should move to the toggle in the header when the start sidebar closes while it has the focus', async ({
    page,
  }) => {
    await initCanvasWithOpenSidebars(page);
    await page.locator('#start button').focus();

    await setProperty(getHost(page), 'sidebarStartOpen', false);

    await expect(getHost(page).locator('.header p-button button')).toBeFocused();
  });

  test('should move to the header when the end sidebar closes while it has the focus', async ({ page }) => {
    await initCanvasWithOpenSidebars(page);
    await page.locator('#end button').focus();

    await setProperty(getHost(page), 'sidebarEndOpen', false);

    await expect(getHost(page).locator('.header')).toBeFocused();
  });

  test('should stay where it is when a sidebar closes that does not have the focus', async ({ page }) => {
    await initCanvasWithOpenSidebars(page);
    const pageButton = page.locator('#page button');
    await pageButton.focus();

    await setProperty(getHost(page), 'sidebarStartOpen', false);
    await waitForStencilLifecycle(page);

    await expect(pageButton).toBeFocused();
  });
});

test.describe('lifecycle', () => {
  test('should work without unnecessary round trips on init', async ({ page }) => {
    await initCanvas(page);
    const status = await getLifecycleStatus(page);

    expect(status.componentDidLoad['p-canvas'], 'componentDidLoad: p-canvas').toBe(1);
    expect(status.componentDidLoad['p-button'], 'componentDidLoad: p-button').toBe(2);
    expect(status.componentDidLoad['p-icon'], 'componentDidLoad: p-icon').toBe(2);
    expect(status.componentDidLoad['p-crest'], 'componentDidLoad: p-crest').toBe(1);
    expect(status.componentDidLoad['p-wordmark'], 'componentDidLoad: p-wordmark').toBe(1);

    expect(status.componentDidLoad.all, 'componentDidLoad: all').toBe(7);
    expect(status.componentDidUpdate.all, 'componentDidUpdate: all').toBe(0);
  });

  test('should work without unnecessary round trips after state change', async ({ page }) => {
    await initCanvas(page);
    const host = getHost(page);

    await setProperty(host, 'sidebarStartOpen', true);
    await waitForStencilLifecycle(page);
    // WebKit on Linux renders no frame for seconds once the header's backdrop-filter layers appear, so the update starts late.
    await expect
      .poll(async () => (await getLifecycleStatus(page)).componentDidUpdate['p-canvas'], {
        message: 'componentDidUpdate: p-canvas',
        timeout: 10000,
      })
      .toBe(1);
    const status = await getLifecycleStatus(page);

    expect(status.componentDidUpdate['p-button'], 'componentDidUpdate: p-button').toBe(1);

    expect(status.componentDidLoad.all, 'componentDidLoad: all').toBe(7);
    expect(status.componentDidUpdate.all, 'componentDidUpdate: all').toBe(2);
  });
});
