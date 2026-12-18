import { expect, test } from '@porsche-design-system/testing/playwright';
import type { Page } from 'playwright';
import { getLifecycleStatus, setContentWithDesignSystem, setProperty, waitForStencilLifecycle } from '../helpers';

const initCanvas = async (page: Page): Promise<void> => {
  await setContentWithDesignSystem(page, `<p-canvas><span slot="title">App name</span></p-canvas>`);
};

const getHost = (page: Page) => page.locator('p-canvas');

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
      await setContentWithDesignSystem(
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
    await setContentWithDesignSystem(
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
});

test.describe('focus of a sidebar that closes', () => {
  const initCanvasWithOpenSidebars = async (page: Page): Promise<void> => {
    await setContentWithDesignSystem(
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
