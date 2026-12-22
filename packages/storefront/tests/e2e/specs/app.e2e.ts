import { expect, test } from '@porsche-design-system/testing/playwright';

test('should have working home page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[slot="title"]')).toContainText('Porsche Design System');
});

test('should keep the navigation sidebar in line with the layout of the canvas', async ({ page }) => {
  const canvas = page.locator('p-canvas');

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/');
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', true);

  // p-canvas switches to its narrow layout below 1000px
  await page.setViewportSize({ width: 999, height: 900 });
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);

  await page.reload();
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);

  await page.setViewportSize({ width: 1000, height: 900 });
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', true);
});

test('should lock the page while the navigation sidebar is open below 1000px and focus the page after navigating', async ({
  page,
}) => {
  const canvas = page.locator('p-canvas');
  const main = canvas.locator('main');

  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto('/');
  await expect(main).not.toHaveAttribute('inert');

  // A click before the page is hydrated emits the event to nobody, so it is repeated until the sidebar is open.
  await expect(async () => {
    const isOpen = (): Promise<boolean> =>
      canvas.evaluate((el: HTMLElement & { sidebarStartOpen?: boolean }) => el.sidebarStartOpen === true);
    if (!(await isOpen())) {
      await canvas.locator('header').getByRole('button', { name: 'Open navigation sidebar' }).click({ timeout: 1000 });
    }
    expect(await isOpen()).toBe(true);
  }).toPass();
  await expect(main).toHaveAttribute('inert');

  const navigation = page.getByRole('navigation', { name: 'Main' });
  await navigation.getByText('Components', { exact: true }).click();
  await navigation.locator('a[href$="/components/introduction/"]').click();

  await expect(page).toHaveURL(/\/components\/introduction\/$/);
  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);
  await expect(main).not.toHaveAttribute('inert');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('should move the focus to the toggle of the navigation sidebar when the sidebar closes below 1000px', async ({
  page,
}) => {
  const canvas = page.locator('p-canvas');

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/');
  // the open sidebar takes the focus once the canvas has rendered it, until then it is inert
  await expect(canvas.locator('aside').first()).not.toHaveAttribute('inert');
  const summary = page.getByRole('navigation', { name: 'Main' }).locator('p-accordion summary').first();
  await summary.focus();
  await expect(summary).toBeFocused();

  // as a narrower window or a higher zoom level does
  await page.setViewportSize({ width: 999, height: 900 });

  await expect(canvas).toHaveJSProperty('sidebarStartOpen', false);
  await expect(canvas.locator('header').getByRole('button', { name: 'Open navigation sidebar' })).toBeFocused();
});

test('should move the focus into a sidebar that is opened from the header and back once it is closed', async ({
  page,
}) => {
  const canvas = page.locator('p-canvas');
  const header = canvas.locator('header');
  const [sidebarStart, sidebarEnd] = [canvas.locator('aside').first(), canvas.locator('aside').last()];
  const closeNavigation = sidebarStart.getByRole('button', { name: 'Close navigation sidebar' });
  const openNavigation = header.getByRole('button', { name: 'Open navigation sidebar' });
  // the last control of the header, whose label changes with the state of the sidebar
  const settings = page.locator('p-canvas > p-button[slot="header-end"]').last().locator('button');
  const closeSettings = sidebarEnd.getByRole('button', { name: 'Close settings sidebar' });

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/');
  // the navigation is open once the page is hydrated, and operable once the canvas has rendered it
  await expect(sidebarStart).not.toHaveAttribute('inert');

  await closeNavigation.focus();
  await page.keyboard.press('Enter');
  await expect(openNavigation).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(closeNavigation).toBeFocused();

  await settings.focus();
  await page.keyboard.press('Enter');
  await expect(canvas).toHaveJSProperty('sidebarEndOpen', true);
  await expect(closeSettings).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(canvas).toHaveJSProperty('sidebarEndOpen', false);
  await expect(settings).toBeFocused();
});

test('should focus the page and not the settings sidebar after navigating to a page that opens it', async ({
  page,
}) => {
  const canvas = page.locator('p-canvas');

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/');
  await expect(canvas.locator('aside').first()).not.toHaveAttribute('inert');

  const navigation = page.getByRole('navigation', { name: 'Main' });
  await navigation.getByText('Components', { exact: true }).click();
  await navigation.locator('a[href$="/components/button/configurator/"]').click();

  await expect(page).toHaveURL(/\/components\/button\/configurator\/$/);
  await expect(canvas).toHaveJSProperty('sidebarEndOpen', true);
  await expect(canvas.locator('aside').last()).not.toHaveAttribute('inert');
  await expect(page.locator('#main-content')).toBeFocused();
});

for (const { name, from, link } of [
  { name: 'home page', from: '/designing/introduction/', link: 'a[slot="title"]' },
  { name: 'documentation page', from: '/', link: '#main-content p-link a[href$="/designing/introduction/"]' },
]) {
  test(`should show the focus of the ${name} around its heading after navigating by keyboard only`, async ({
    page,
  }) => {
    const main = page.locator('#main-content');
    const heading = main.locator('p-heading').first();
    const open = async () => {
      await page.goto(from);
      // the navigation is open once the page is hydrated, before that a link loads the page anew
      await expect(page.locator('p-canvas aside').first()).not.toHaveAttribute('inert');
    };

    await page.setViewportSize({ width: 1400, height: 900 });

    await open();
    await page.locator(link).first().click();
    await expect(main).toBeFocused();
    await expect(main).toHaveCSS('outline-style', 'none');
    await expect(heading).toHaveCSS('outline-style', 'none');

    await open();
    await page.locator(link).first().press('Enter');
    await expect(main).toBeFocused();
    await expect(main).toHaveCSS('outline-style', 'none');
    await expect(heading).toHaveCSS('outline-style', 'solid');
    await expect(heading).toHaveCSS('outline-width', '2px');
  });
}

test('should move the focus to the content with the skip link and continue with the tabs of the page', async ({
  page,
}) => {
  const main = page.locator('#main-content');

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/components/button/usage/');
  await expect(page.locator('p-canvas aside').first()).not.toHaveAttribute('inert');

  await page.getByRole('link', { name: 'Skip to content' }).press('Enter');
  await expect(main).toBeFocused();
  await expect(main.locator('p-heading').first()).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Tab');
  await expect(page.locator('#content-navigation a:focus')).toHaveCount(1);
});

test.describe('animation of the navigation sidebar', () => {
  test.use({ motion: 'on' });

  test('should follow the layout without an animation and be animated when its toggle is used', async ({ page }) => {
    const canvas = page.locator('p-canvas');
    const sidebarStart = canvas.locator('aside').first();
    // the transitions that run on what the canvas renders itself, less those that are cancelled before they are painted
    const getTransitions = (): Promise<number> =>
      page.evaluate(
        () =>
          new Promise<number>((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() =>
                resolve((window as unknown as { canvasTransitions: number }).canvasTransitions)
              )
            )
          )
      );

    await page.setViewportSize({ width: 1400, height: 900 });
    await page.goto('/');
    // the navigation is open once the page is hydrated
    await expect(sidebarStart).not.toHaveAttribute('inert');
    await canvas.evaluate((host) => {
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

    await page.setViewportSize({ width: 999, height: 900 });
    await expect(sidebarStart).toHaveAttribute('inert');
    await expect(sidebarStart).not.toBeInViewport();
    await expect.poll(getTransitions).toBe(0);

    await page.setViewportSize({ width: 1000, height: 900 });
    await expect(sidebarStart).not.toHaveAttribute('inert');
    await expect(sidebarStart).toBeInViewport({ ratio: 1 });
    await expect.poll(getTransitions).toBe(0);

    await sidebarStart.getByRole('button', { name: 'Close navigation sidebar' }).click();
    await expect(sidebarStart).toHaveAttribute('inert');
    expect(await getTransitions()).toBeGreaterThan(0);
  });
});
