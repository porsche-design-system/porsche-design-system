import { type Locator, type Page } from '@playwright/test';
import type {
  CarouselAriaAttribute,
  SelectedAriaAttributes,
} from '@porsche-design-system/components/dist/types/bundle';
import { assertDefined } from '@porsche-design-system/testing/assert-defined';
import { expect, test } from '@porsche-design-system/testing/playwright';
import {
  addEventListener,
  getActiveElementId,
  getActiveElementIdInShadowRoot,
  getActiveElementTagNameInShadowRoot,
  getAttribute,
  getCssClasses,
  getElementStyle,
  getEventSummary,
  getLifecycleStatus,
  goto,
  reattachElement,
  setContentWithDesignSystem,
  setProperty,
  skipInBrowsers,
  waitForComponentsReady,
  waitForStencilLifecycle,
} from '../helpers';

type InitOptions = {
  aria?: SelectedAriaAttributes<CarouselAriaAttribute>;
  slidesPerPage?: number | string;
  amountOfSlides?: number;
  withFocusableElements?: boolean;
  rewind?: boolean;
  activeSlideIndex?: number;
  focusOnCenterSlide?: boolean;
  skipLinkTarget?: string;
  dir?: 'ltr' | 'rtl';
  trimSpace?: boolean;
  pagination?: boolean;
  heading?: string;
  controlsBackground?: 'canvas' | 'surface' | 'frosted';
  controlsLayout?: 'bar' | 'rail' | 'edges';
};

const initCarousel = (page: Page, opts?: InitOptions) => {
  const {
    aria,
    slidesPerPage = 1,
    amountOfSlides = 3,
    withFocusableElements = false,
    rewind = true,
    activeSlideIndex,
    focusOnCenterSlide = false,
    skipLinkTarget,
    dir = 'ltr',
    trimSpace = true,
    pagination = true,
    heading = 'Heading',
    controlsBackground,
    controlsLayout,
  } = opts || {};

  const slides = Array.from(Array(amountOfSlides))
    .map((_, i) => {
      const link = withFocusableElements ? ` <a id="link-${i + 1}" href="#" onclick="return false;">Link</a>` : '';
      return `<div id="slide${i + 1}">Slide ${i + 1}${link}</div>`;
    })
    .join('\n  ');

  const focusableElementBefore = withFocusableElements ? '<a id="link-before" href="#">Link before</a>' : '';
  const focusableElementAfter = withFocusableElements ? '<a id="link-after" href="#">Link after</a>' : '';
  const attrs = [
    aria && `aria="${aria}"`,
    slidesPerPage ? `slides-per-page="${slidesPerPage}"` : '',
    rewind ? 'rewind="true"' : '',
    activeSlideIndex ? `active-slide-index="${activeSlideIndex}"` : '',
    focusOnCenterSlide ? `focus-on-center-slide="${focusOnCenterSlide}"` : '',
    skipLinkTarget ? `skip-link-target="${skipLinkTarget}"` : '',
    dir ? `dir="${dir}"` : '',
    trimSpace ? `trim-space="true"` : '',
    pagination ? `pagination="${pagination}"` : '',
    heading ? `heading="${heading}"` : '',
    controlsBackground ? `controls-background="${controlsBackground}"` : '',
    controlsLayout ? `controls-layout="${controlsLayout}"` : '',
  ].join(' ');

  const content = `${focusableElementBefore}<p-carousel ${attrs}>
  ${slides}
</p-carousel>${focusableElementAfter}`;

  return setContentWithDesignSystem(page, content);
};

const getHost = (page: Page) => page.locator('p-carousel');
const getSplide = (page: Page) => page.locator('#splide');
const getSplideTrack = (page: Page) => page.locator('p-carousel .splide__track');
const getSlides = (page: Page) => page.getByRole('group');
const getSlideElements = async (page: Page) => page.getByRole('group').all();
const getButtonPrev = (page: Page) => page.locator('p-carousel p-button-pure:first-of-type button');
const getButtonNext = (page: Page) => page.locator('p-carousel p-button-pure:last-of-type button');
const getPagination = (page: Page) => page.locator('p-carousel .pagination');
const getPaginationBullets = async (page: Page) => getPagination(page).locator('span').all();
const getSkipLink = (page: Page) => page.locator('p-carousel .skip-link a');
const getHeader = (page: Page) => page.locator('p-carousel .header');
const getControls = (page: Page) => page.locator('p-carousel .controls');
const getControlPrev = (page: Page) => getControls(page).locator('p-button:first-of-type button');
const getControlNext = (page: Page) => getControls(page).locator('p-button:last-of-type button');
const getBullets = (page: Page) => getControls(page).locator('.bullet');
const getEdgePrev = (page: Page) => page.locator('p-carousel .stage > .control--prev button');
const getEdgeNext = (page: Page) => page.locator('p-carousel .stage > .control--next button');
const getSlideStatus = (page: Page) => page.locator('p-carousel .slide-status');
// whether the element is painted above the slides at its center, though it precedes them in the DOM
const isPaintedOnTop = (locator: Locator): Promise<boolean> =>
  locator.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    const topmost = (el.getRootNode() as ShadowRoot).elementFromPoint(left + width / 2, top + height / 2);
    return !!topmost && (el === topmost || el.contains(topmost));
  });
const isElementCompletelyInViewport = (slide: Locator) => expect(slide).toBeInViewport({ ratio: 1 });
const isElementNotInViewport = (slide: Locator) => expect(slide).not.toBeInViewport({ ratio: 1 });
const waitForSlideToBeActive = (slide: Locator) => expect(slide).toHaveClass(/is-active/);
const addSlide = (host: Locator): Promise<void> => {
  return host.evaluate((host) => {
    const el = document.createElement('div');
    el.innerText = `Slide ${host.children.length + 1}`;
    host.append(el);
  });
};
const removeSlide = async (host: Locator): Promise<void> => {
  return host.evaluate((host) => {
    host.children[host.children.length - 1].remove();
  });
};

test('should move slides on prev button clicks', async ({ page }) => {
  await initCarousel(page);
  const buttonPrev = getButtonPrev(page);
  const [slide1, slide2, slide3] = await getSlideElements(page);

  await isElementCompletelyInViewport(slide1);
  await isElementNotInViewport(slide2);
  await isElementNotInViewport(slide3);

  await buttonPrev.click();
  await waitForSlideToBeActive(slide3);
  await isElementNotInViewport(slide1);
  await isElementNotInViewport(slide2);
  await isElementCompletelyInViewport(slide3);

  await buttonPrev.click();
  await waitForSlideToBeActive(slide2);
  await isElementNotInViewport(slide1);
  await isElementCompletelyInViewport(slide2);
  await isElementNotInViewport(slide3);

  await buttonPrev.click();
  await waitForSlideToBeActive(slide1);
  await isElementCompletelyInViewport(slide1);
  await isElementNotInViewport(slide2);
  await isElementNotInViewport(slide3);
});

test('should move slides on next button clicks', async ({ page }) => {
  await initCarousel(page);
  const buttonNext = getButtonNext(page);
  const [slide1, slide2, slide3] = await getSlideElements(page);

  await isElementCompletelyInViewport(slide1);
  await isElementNotInViewport(slide2);
  await isElementNotInViewport(slide3);

  await buttonNext.click();
  await waitForSlideToBeActive(slide2);
  await isElementNotInViewport(slide1);
  await isElementCompletelyInViewport(slide2);
  await isElementNotInViewport(slide3);

  await buttonNext.click();
  await waitForSlideToBeActive(slide3);
  await isElementNotInViewport(slide1);
  await isElementNotInViewport(slide2);
  await isElementCompletelyInViewport(slide3);

  await buttonNext.click();
  await waitForSlideToBeActive(slide1);
  await isElementCompletelyInViewport(slide1);
  await isElementNotInViewport(slide2);
  await isElementNotInViewport(slide3);
});

test('should update slide status on navigation button clicks', async ({ page }) => {
  await initCarousel(page);
  const slideStatus = getSlideStatus(page);

  await expect(slideStatus).toBeEmpty();
  await getButtonNext(page).click();
  await expect(slideStatus).toHaveText('2 of 3');
  await getButtonPrev(page).click();
  await expect(slideStatus).toHaveText('1 of 3');
});

test('should update pagination on prev button clicks', async ({ page }) => {
  await initCarousel(page);
  const buttonPrev = getButtonPrev(page);
  const [bullet1, bullet2, bullet3] = await getPaginationBullets(page);

  expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await buttonPrev.click();
  expect(await getCssClasses(bullet1)).toBe('bullet');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet bullet--active');

  await buttonPrev.click();
  expect(await getCssClasses(bullet1)).toBe('bullet');
  expect(await getCssClasses(bullet2)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await buttonPrev.click();
  expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet');
});

test('should update infinite pagination on prev button clicks', async ({ page }) => {
  await initCarousel(page, { amountOfSlides: 6 });
  const buttonPrev = getButtonPrev(page);
  const paginationBullets = await getPaginationBullets(page);

  expect(await getCssClasses(paginationBullets[0])).toBe('bullet bullet--active');
  expect(await getCssClasses(paginationBullets[1])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[2])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[3])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[4])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[5])).toBe('bullet');

  await buttonPrev.click();
  expect(await getCssClasses(paginationBullets[0])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[1])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[2])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[3])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[4])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[5])).toBe('bullet bullet--active');

  await buttonPrev.click();
  expect(await getCssClasses(paginationBullets[0])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[1])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[2])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[3])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[4])).toBe('bullet bullet--active');
  expect(await getCssClasses(paginationBullets[5])).toBe('bullet');

  await buttonPrev.click();
  expect(await getCssClasses(paginationBullets[0])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[1])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[2])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[3])).toBe('bullet bullet--active');
  expect(await getCssClasses(paginationBullets[4])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[5])).toBe('bullet bullet--infinite');
});

test('should update pagination on next button clicks', async ({ page }) => {
  await initCarousel(page);
  const buttonNext = getButtonNext(page);
  const [bullet1, bullet2, bullet3] = await getPaginationBullets(page);

  expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await buttonNext.click();
  expect(await getCssClasses(bullet1)).toBe('bullet');
  expect(await getCssClasses(bullet2)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await buttonNext.click();
  expect(await getCssClasses(bullet1)).toBe('bullet');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet bullet--active');

  await buttonNext.click();
  expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet');
});

test('should update pagination in focusOnCenterSlide mode if slidesPerPage changed dynamically and on next button clicks', async ({
  page,
}) => {
  await initCarousel(page, {
    slidesPerPage: 1,
    amountOfSlides: 6,
    activeSlideIndex: 0,
    focusOnCenterSlide: true,
  });
  const host = getHost(page);
  const buttonNext = getButtonNext(page);
  const pagination = getPagination(page);
  const [bullet1, bullet2, bullet3] = await getPaginationBullets(page);

  expect(await pagination.evaluate((el) => el.children.length)).toBe(6);
  expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await buttonNext.click();
  expect(await getCssClasses(bullet1)).toBe('bullet');
  expect(await getCssClasses(bullet2)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await setProperty(host, 'slidesPerPage', 3);
  await waitForStencilLifecycle(page);
  expect(await pagination.evaluate((el) => el.children.length)).toBe(6);

  expect(await getCssClasses(bullet1)).toBe('bullet');
  expect(await getCssClasses(bullet2)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await buttonNext.click();
  expect(await getCssClasses(bullet1)).toBe('bullet bullet--infinite');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet bullet--active');
});

test('should update slide width and pagination when slidesPerPage is changed at runtime', async ({ page }) => {
  await initCarousel(page, { amountOfSlides: 6, slidesPerPage: 1 });
  const host = getHost(page);
  const pagination = getPagination(page);

  expect(await pagination.evaluate((el) => el.children.length)).toBe(6);
  const boundingBoxBefore = await getSlides(page).first().boundingBox();
  assertDefined(boundingBoxBefore);
  const { width: widthBefore } = boundingBoxBefore;

  await setProperty(host, 'slidesPerPage', 3);
  await waitForStencilLifecycle(page);

  // 6 slides at 3 per page = 6 - 3 + 1 = 4 pages
  expect(await pagination.evaluate((el) => el.children.length)).toBe(4);
  const boundingBoxAfter = await getSlides(page).first().boundingBox();
  assertDefined(boundingBoxAfter);
  const { width: widthAfter } = boundingBoxAfter;
  expect(widthAfter).toBeLessThan(widthBefore / 2);
});

test('should enable the prev button on the first slide when rewind is changed at runtime', async ({ page }) => {
  await initCarousel(page, { rewind: false });
  const host = getHost(page);
  const buttonPrev = getButtonPrev(page);
  const [, , slide3] = await getSlideElements(page);

  await expect(buttonPrev).toHaveAttribute('aria-disabled', 'true');

  await setProperty(host, 'rewind', true);
  await waitForStencilLifecycle(page);

  await expect(buttonPrev).not.toHaveAttribute('aria-disabled');
  await expect(buttonPrev).toHaveAccessibleName('Go to last slide');

  await buttonPrev.click();
  await waitForSlideToBeActive(slide3);

  await setProperty(host, 'rewind', false);
  await waitForStencilLifecycle(page);

  await expect(getButtonNext(page)).toHaveAttribute('aria-disabled', 'true');
});

test('should keep the active slide and emit no update event when rewind and intl are changed at runtime', async ({
  page,
}) => {
  await initCarousel(page, { rewind: false });
  const host = getHost(page);
  const [, slide2] = await getSlideElements(page);

  await getButtonNext(page).click();
  await waitForSlideToBeActive(slide2);
  await addEventListener(host, 'update');

  await setProperty(host, 'rewind', true);
  await waitForStencilLifecycle(page);
  await setProperty(host, 'intl', { next: 'Nächster Slide' });
  await waitForStencilLifecycle(page);

  await waitForSlideToBeActive(slide2);
  await isElementCompletelyInViewport(slide2);
  await expect(getButtonNext(page)).toHaveAccessibleName('Nächster Slide');
  expect((await getEventSummary(host, 'update')).counter).toBe(0);
});

test('should keep the focus within a slide when intl is changed at runtime', async ({ page }) => {
  await initCarousel(page, { withFocusableElements: true });
  const host = getHost(page);

  await page.locator('#link-1').focus();
  await setProperty(host, 'intl', { next: 'Nächster Slide' });
  await waitForStencilLifecycle(page);

  await expect(getButtonNext(page)).toHaveAccessibleName('Nächster Slide');
  expect(await getActiveElementId(page)).toBe('link-1');
});

test('should rename the prev/next buttons and the slides when intl is changed at runtime', async ({ page }) => {
  await initCarousel(page);
  const host = getHost(page);

  await expect(getButtonNext(page)).toHaveAccessibleName('Next slide');

  await setProperty(host, 'intl', {
    prev: 'Vorheriger Slide',
    next: 'Nächster Slide',
    first: 'Zum ersten Slide',
    last: 'Zum letzten Slide',
    slideLabel: 'Slide %s von %s',
  });
  await waitForStencilLifecycle(page);

  await expect(getButtonNext(page)).toHaveAccessibleName('Nächster Slide');
  await expect(getButtonPrev(page)).toHaveAccessibleName('Zum letzten Slide');
  await expect(getSlides(page).first()).toHaveAccessibleName('Slide 1 von 3');
});

test('should move slide by slide up to the last one when focusOnCenterSlide is changed at runtime', async ({
  page,
}) => {
  await initCarousel(page, { amountOfSlides: 6, slidesPerPage: 3, rewind: false });
  const host = getHost(page);
  const pagination = getPagination(page);
  const buttonNext = getButtonNext(page);
  const slides = await getSlideElements(page);

  // 6 slides at 3 per page = 6 - 3 + 1 = 4 pages
  expect(await pagination.evaluate((el) => el.children.length)).toBe(4);

  await setProperty(host, 'focusOnCenterSlide', true);
  await waitForStencilLifecycle(page);

  // every slide is a position of its own now
  expect(await pagination.evaluate((el) => el.children.length)).toBe(6);
  for (const slide of slides.slice(1)) {
    await buttonNext.click();
    await waitForSlideToBeActive(slide);
  }
});

test('should center the first slide when trimSpace is changed at runtime', async ({ page }) => {
  await initCarousel(page, { amountOfSlides: 6, slidesPerPage: 3, focusOnCenterSlide: true, trimSpace: true });
  const host = getHost(page);
  const getFirstSlideX = async (): Promise<number> => {
    const box = await getSlides(page).first().boundingBox();
    assertDefined(box);
    return box.x;
  };
  const xBefore = await getFirstSlideX();

  await setProperty(host, 'trimSpace', false);
  await waitForStencilLifecycle(page);

  // without trimmed space the active slide is centered, which leaves the room of one slide before the first one
  await expect.poll(getFirstSlideX).toBeGreaterThan(xBefore + 100);

  await setProperty(host, 'trimSpace', true);
  await waitForStencilLifecycle(page);

  await expect.poll(getFirstSlideX).toBe(xBefore);
});

// 6 slides at 3 per page are 4 pages, so the last slide, at index 5, is no position of its own any more
for (const [prop, value, initOptions] of [
  ['slidesPerPage', 3, { slidesPerPage: 1 }],
  ['focusOnCenterSlide', false, { slidesPerPage: 3, focusOnCenterSlide: true }],
] as const) {
  test(`should move to the last page when ${prop} is changed at runtime on the last slide`, async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 6, activeSlideIndex: 5, rewind: false, ...initOptions });
    const host = getHost(page);
    const pagination = getPagination(page);
    const [, , slide3, slide4, , slide6] = await getSlideElements(page);
    await waitForSlideToBeActive(slide6);

    await setProperty(host, prop, value);
    await waitForStencilLifecycle(page);

    await waitForSlideToBeActive(slide4);
    await isElementCompletelyInViewport(slide6);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(4);
    await expect(pagination.locator(':last-child')).toHaveClass(/bullet--active/);
    await expect(getButtonNext(page)).toHaveAttribute('aria-disabled', 'true');

    await getButtonPrev(page).click();
    await waitForSlideToBeActive(slide3);
  });
}

test('should update infinite pagination on next button clicks', async ({ page }) => {
  await initCarousel(page, { amountOfSlides: 6 });
  const buttonNext = getButtonNext(page);
  const paginationBullets = await getPaginationBullets(page);

  expect(await getCssClasses(paginationBullets[0])).toBe('bullet bullet--active');
  expect(await getCssClasses(paginationBullets[1])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[2])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[3])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[4])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[5])).toBe('bullet');

  await buttonNext.click();
  expect(await getCssClasses(paginationBullets[0])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[1])).toBe('bullet bullet--active');
  expect(await getCssClasses(paginationBullets[2])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[3])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[4])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[5])).toBe('bullet');

  await buttonNext.click();
  expect(await getCssClasses(paginationBullets[0])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[1])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[2])).toBe('bullet bullet--active');
  expect(await getCssClasses(paginationBullets[3])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[4])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[5])).toBe('bullet');

  await buttonNext.click();
  expect(await getCssClasses(paginationBullets[0])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[1])).toBe('bullet bullet--infinite');
  expect(await getCssClasses(paginationBullets[2])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[3])).toBe('bullet bullet--active');
  expect(await getCssClasses(paginationBullets[4])).toBe('bullet');
  expect(await getCssClasses(paginationBullets[5])).toBe('bullet bullet--infinite');
});

test('should have working pagination and prev/next buttons after reconnect', async ({ page }) => {
  await initCarousel(page);
  const host = getHost(page);
  const buttonPrev = getButtonPrev(page);
  const buttonNext = getButtonNext(page);
  const [slide1, slide2, slide3] = await getSlideElements(page);

  await reattachElement(host);
  // different refs after reconnect, so we have to select them here
  const [bullet1, bullet2, bullet3] = await getPaginationBullets(page);

  await isElementCompletelyInViewport(slide1);
  await isElementNotInViewport(slide2);
  await isElementNotInViewport(slide3);
  expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await buttonNext.click();
  await waitForSlideToBeActive(slide2);
  await isElementNotInViewport(slide1);
  await isElementCompletelyInViewport(slide2);
  await isElementNotInViewport(slide3);
  expect(await getCssClasses(bullet1)).toBe('bullet');
  expect(await getCssClasses(bullet2)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet3)).toBe('bullet');

  await buttonPrev.click();
  await waitForSlideToBeActive(slide1);
  await isElementCompletelyInViewport(slide1);
  await isElementNotInViewport(slide2);
  await isElementNotInViewport(slide3);
  expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
  expect(await getCssClasses(bullet2)).toBe('bullet');
  expect(await getCssClasses(bullet3)).toBe('bullet');
});

test('should disable prev/next buttons on first/last slide when rewind=false', async ({ page }) => {
  await initCarousel(page, { rewind: false });
  const buttonPrev = getButtonPrev(page);
  const buttonNext = getButtonNext(page);
  const [slide1, slide2, slide3] = await getSlideElements(page);

  await expect(buttonPrev).toHaveAttribute('aria-disabled', 'true');
  await expect(buttonNext).not.toHaveAttribute('aria-disabled');

  await buttonNext.click();
  await waitForSlideToBeActive(slide2);
  await expect(buttonPrev).not.toHaveAttribute('aria-disabled');
  await expect(buttonNext).not.toHaveAttribute('aria-disabled');

  await buttonNext.click();
  await waitForSlideToBeActive(slide3);
  await expect(buttonPrev).not.toHaveAttribute('aria-disabled');
  await expect(buttonNext).toHaveAttribute('aria-disabled', 'true');

  await buttonPrev.click();
  await waitForSlideToBeActive(slide2);
  await expect(buttonPrev).not.toHaveAttribute('aria-disabled');
  await expect(buttonNext).not.toHaveAttribute('aria-disabled');

  await buttonPrev.click();
  await waitForSlideToBeActive(slide1);
  await expect(buttonPrev).toHaveAttribute('aria-disabled', 'true');
  await expect(buttonNext).not.toHaveAttribute('aria-disabled');
});

test('should not have pagination and prev/next buttons when there is only one page and slidesPerPage is not auto', async ({
  page,
}) => {
  await initCarousel(page, { slidesPerPage: 3 });
  const buttonPrev = page.locator('p-carousel p-button-pure:first-of-type');
  const buttonNext = page.locator('p-carousel p-button-pure:last-of-type');
  const pagination = getPagination(page);

  await expect(buttonPrev).toHaveCount(0);
  await expect(buttonNext).toHaveCount(0);
  await expect(pagination).toHaveCount(0);
});

test('should have normal cursor when there is only one page and slidesPerPage is not auto', async ({ page }) => {
  await initCarousel(page, { slidesPerPage: 3 });
  const track = await getSplideTrack(page);
  expect(await getElementStyle(track, 'cursor')).toBe('auto');
});

test('should have grab cursor when there is only more than one page', async ({ page }) => {
  await initCarousel(page);
  const track = await getSplideTrack(page);
  expect(await getElementStyle(track, 'cursor')).toBe('grab');
});

test('should navigate to slide when pagination is clicked', async ({ page }) => {
  await initCarousel(page);
  const [bullet1, bullet2, bullet3] = await getPaginationBullets(page);
  const [slide1, slide2, slide3] = await getSlideElements(page);

  await bullet2.click();
  await waitForSlideToBeActive(slide2);

  await bullet3.click();
  await waitForSlideToBeActive(slide3);

  await bullet1.click();
  await waitForSlideToBeActive(slide1);
});

test('should give a bullet of the pagination the color of the active bullet on hover', async ({ page }) => {
  await initCarousel(page);
  const bullets = getPagination(page).locator('span');
  const getColor = (bullet: Locator): Promise<string> => getElementStyle(bullet, 'backgroundColor');
  const activeColor = await getColor(bullets.nth(0));
  const color = await getColor(bullets.nth(1));

  expect(color).not.toBe(activeColor);

  await bullets.nth(1).hover();
  await expect.poll(() => getColor(bullets.nth(1))).toBe(activeColor);

  await bullets.nth(2).hover();
  await expect.poll(() => getColor(bullets.nth(1))).toBe(color);
});

test('should navigate to slide when infinite pagination is clicked', async ({ page }) => {
  await initCarousel(page, { amountOfSlides: 6 });
  const bullets = await getPaginationBullets(page);
  const slides = await getSlideElements(page);

  await bullets[1].click();
  await waitForSlideToBeActive(slides[1]);

  await bullets[2].click();
  await waitForSlideToBeActive(slides[2]);

  await bullets[0].click();
  await waitForSlideToBeActive(slides[0]);

  await bullets[4].click();
  await waitForSlideToBeActive(slides[4]);

  await bullets[5].click();
  await waitForSlideToBeActive(slides[5]);

  await bullets[1].click();
  await waitForSlideToBeActive(slides[1]);
});

test.describe('adding/removing slides', () => {
  test('should update tabindex attribute of slide', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 2 });
    const host = getHost(page);
    const [slide1, slide2] = await getSlideElements(page);
    await waitForStencilLifecycle(page);

    expect(await getAttribute(slide1, 'tabindex')).toBe('0');
    expect(await getAttribute(slide2, 'tabindex')).toBe('0');

    await addSlide(host);
    await waitForStencilLifecycle(page);
    const [slide1Added, slide2Added, slide3Added] = await getSlideElements(page);

    expect(await getAttribute(slide1Added, 'tabindex')).toBe('0');
    expect(await getAttribute(slide2Added, 'tabindex')).toBe('0');
    expect(await getAttribute(slide3Added, 'tabindex')).toBe('0');

    await removeSlide(host);
    await waitForStencilLifecycle(page);
    const [slide1Removed, slide2Removed] = await getSlideElements(page);

    expect(await getAttribute(slide1Removed, 'tabindex')).toBe('0');
    expect(await getAttribute(slide2Removed, 'tabindex')).toBe('0');
  });

  test('should render one slot per slide when the amount of pages stays the same', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 1, slidesPerPage: 3 });
    const host = getHost(page);
    await expect(getSlides(page)).toHaveCount(1);

    await addSlide(host);
    await waitForStencilLifecycle(page);

    await expect(getSlides(page)).toHaveCount(2);
    expect(await host.evaluate((el) => Array.from(el.children).map((c) => c.assignedSlot?.name ?? null))).toEqual([
      'slide-0',
      'slide-1',
    ]);

    await removeSlide(host);
    await waitForStencilLifecycle(page);

    await expect(getSlides(page)).toHaveCount(1);
    expect(await host.evaluate((el) => Array.from(el.children).map((c) => c.assignedSlot?.name ?? null))).toEqual([
      'slide-0',
    ]);
  });

  // 3 slides at 2 per page is 2 pages, so every step here moves the amount of pages.
  test('should render one slot per slide when the amount of pages changes', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 3, slidesPerPage: 2 });
    const host = getHost(page);
    await expect(getSlides(page)).toHaveCount(3);

    await addSlide(host);
    await waitForStencilLifecycle(page);

    await expect(getSlides(page)).toHaveCount(4);
    expect(await host.evaluate((el) => Array.from(el.children).map((c) => c.assignedSlot?.name ?? null))).toEqual([
      'slide-0',
      'slide-1',
      'slide-2',
      'slide-3',
    ]);

    await removeSlide(host);
    await waitForStencilLifecycle(page);

    await expect(getSlides(page)).toHaveCount(3);
    expect(await host.evaluate((el) => Array.from(el.children).map((c) => c.assignedSlot?.name ?? null))).toEqual([
      'slide-0',
      'slide-1',
      'slide-2',
    ]);
  });

  test('should update pagination', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 2 });
    const host = getHost(page);

    const pagination = getPagination(page);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(2);
    const [bullet1, bullet2] = await getPaginationBullets(page);
    expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
    expect(await getCssClasses(bullet2)).toBe('bullet');

    await addSlide(host);
    await waitForStencilLifecycle(page);

    await expect(getSlides(page)).toHaveCount(3);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(3);
    const [, , bullet3] = await getPaginationBullets(page);
    expect(await getCssClasses(bullet3)).toBe('bullet');

    await removeSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(2);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(2);
  });

  test('should update pagination in focusOnCenterSlide mode', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 6, slidesPerPage: 3, activeSlideIndex: 0, focusOnCenterSlide: true });
    const host = getHost(page);

    const pagination = getPagination(page);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(6);
    const [bullet1, bullet2] = await getPaginationBullets(page);
    expect(await getCssClasses(bullet1)).toBe('bullet bullet--active');
    expect(await getCssClasses(bullet2)).toBe('bullet');

    await addSlide(host);
    await waitForStencilLifecycle(page);

    await expect(getSlides(page)).toHaveCount(7);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(7);
    const [, , bullet3] = await getPaginationBullets(page);
    expect(await getCssClasses(bullet3)).toBe('bullet');

    await removeSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(6);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(6);
  });

  test('should update infinite pagination', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 6 });
    const host = getHost(page);

    const pagination = getPagination(page);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(6);
    const bullets = await getPaginationBullets(page);
    expect(await getCssClasses(bullets[0])).toBe('bullet bullet--active');
    expect(await getCssClasses(bullets[1])).toBe('bullet');
    expect(await getCssClasses(bullets[2])).toBe('bullet');
    expect(await getCssClasses(bullets[3])).toBe('bullet');
    expect(await getCssClasses(bullets[4])).toBe('bullet bullet--infinite');
    expect(await getCssClasses(bullets[5])).toBe('bullet');

    await addSlide(host);
    await waitForStencilLifecycle(page);

    await expect(getSlides(page)).toHaveCount(7);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(7);
    const afterSlideBullets = await getPaginationBullets(page);
    expect(await getCssClasses(afterSlideBullets[6])).toBe('bullet');

    await removeSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(6);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(6);
  });

  test('should update aria-labels of prev/next buttons', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 2 });
    const host = getHost(page);
    const buttonPrev = getButtonPrev(page);
    const buttonNext = getButtonNext(page);

    await buttonNext.click();
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(2);
    await expect(buttonPrev).toHaveAttribute('aria-label', 'Previous slide');
    await expect(buttonNext).toHaveAttribute('aria-label', 'Go to first slide');

    await addSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(3);
    await expect(buttonPrev).toHaveAttribute('aria-label', 'Previous slide');
    await expect(buttonNext).toHaveAttribute('aria-label', 'Next slide');

    await removeSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(2);
    await expect(buttonPrev).toHaveAttribute('aria-label', 'Previous slide');
    await expect(buttonNext).toHaveAttribute('aria-label', 'Go to first slide');

    await removeSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(1);

    const buttonPrev2 = page.locator('p-carousel p-button-pure:first-of-type');
    const buttonNext2 = page.locator('p-carousel p-button-pure:last-of-type');
    await expect(buttonPrev2).toHaveCount(0);
    await expect(buttonNext2).toHaveCount(0);
  });

  test('should show/hide pagination and prev/next buttons depending on the amount of pages', async ({ page }) => {
    await initCarousel(page, { slidesPerPage: 2 });
    const host = getHost(page);

    await expect(getSlides(page)).toHaveCount(3);

    const buttonPrev1 = getButtonPrev(page);
    const buttonNext1 = getButtonNext(page);
    const pagination1 = getPagination(page);

    await expect(buttonPrev1).not.toHaveCount(0);
    await expect(buttonNext1).not.toHaveCount(0);
    await expect(pagination1).not.toHaveCount(0);

    await removeSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(2);

    const buttonPrev2 = page.locator('p-carousel p-button-pure:first-of-type');
    const buttonNext2 = page.locator('p-carousel p-button-pure:last-of-type');
    const pagination2 = getPagination(page);

    await expect(buttonPrev2).toHaveCount(0);
    await expect(buttonNext2).toHaveCount(0);
    await expect(pagination2).toHaveCount(0);

    await addSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(3);

    const buttonPrev3 = getButtonPrev(page);
    const buttonNext3 = getButtonNext(page);
    const pagination3 = getPagination(page);

    await expect(buttonPrev3).not.toHaveCount(0);
    await expect(buttonNext3).not.toHaveCount(0);
    await expect(pagination3).not.toHaveCount(0);
  });
});

test.describe('viewport change', () => {
  test('should update visible amount of slides for BreakpointCustomizable slidesPerPage', async ({ page }) => {
    await initCarousel(page, { slidesPerPage: '{ base: 1, s: 2, m: 3}', amountOfSlides: 6 });
    const [slide1, slide2, slide3, slide4, slide5, slide6] = await getSlideElements(page);

    await page.setViewportSize({ height: 1000, width: 350 });
    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);
    await isElementNotInViewport(slide4);
    await isElementNotInViewport(slide5);
    await isElementNotInViewport(slide6);

    await page.setViewportSize({ height: 1000, width: 760 });
    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);
    await isElementNotInViewport(slide4);
    await isElementNotInViewport(slide5);
    await isElementNotInViewport(slide6);

    await page.setViewportSize({ height: 1000, width: 1000 });
    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementNotInViewport(slide4);
    await isElementNotInViewport(slide5);
    await isElementNotInViewport(slide6);
  });

  test('should update pagination for BreakpointCustomizable slidesPerPage', async ({ page }) => {
    await initCarousel(page, { slidesPerPage: '{ base: 1, s: 2, m: 3}', amountOfSlides: 6 });
    const pagination = getPagination(page);

    await page.setViewportSize({ height: 1000, width: 350 });
    await waitForStencilLifecycle(page);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(6);

    await page.setViewportSize({ height: 1000, width: 760 });
    await waitForStencilLifecycle(page);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(5);

    await page.setViewportSize({ height: 1000, width: 1000 });
    await waitForStencilLifecycle(page);
    expect(await pagination.evaluate((el) => el.children.length)).toBe(4);
  });
});

test.describe('focus behavior', () => {
  skipInBrowsers(['firefox', 'webkit']);

  test('should have correct focus cycle for slidesPerPage=1', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 2, slidesPerPage: 1, withFocusableElements: true });
    const host = getHost(page);

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-before');

    await page.keyboard.press('Tab');
    expect(await getActiveElementTagNameInShadowRoot(host)).toBe('P-BUTTON-PURE');

    await page.keyboard.press('Tab');
    expect(await getActiveElementTagNameInShadowRoot(host)).toBe('P-BUTTON-PURE');

    await page.keyboard.press('Tab');
    expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide01');

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-1');

    await page.keyboard.press('Tab');
    expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide02');

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-2');

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-after');
  });

  test('should have correct focus cycle for slidesPerPage=2', async ({ page }) => {
    await initCarousel(page, { slidesPerPage: 2, withFocusableElements: true });
    const host = getHost(page);

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-before');

    await page.keyboard.press('Tab');
    expect(await getActiveElementTagNameInShadowRoot(host)).toBe('P-BUTTON-PURE');

    await page.keyboard.press('Tab');
    expect(await getActiveElementTagNameInShadowRoot(host)).toBe('P-BUTTON-PURE');

    await page.keyboard.press('Tab');
    expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide01');

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-1');

    await page.keyboard.press('Tab');
    expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide02');

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-2');

    await page.keyboard.press('Tab');
    expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide03');

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-3');

    await page.keyboard.press('Tab');
    expect(await getActiveElementId(page)).toBe('link-after');
  });

  test('should have correct focus cycle if next button is clicked and then tabbed', async ({ page }) => {
    await initCarousel(page, { slidesPerPage: 1, withFocusableElements: false });
    const host = getHost(page);
    const [_slide1, slide2, _slide3] = await getSlideElements(page);
    const btnNext = getButtonNext(page);

    await btnNext.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide02');
  });

  test('should not update slide status when movement is caused by focusing a slide', async ({ page }) => {
    await initCarousel(page, { slidesPerPage: 1, withFocusableElements: false });
    const [slide1, slide2] = await getSlideElements(page);
    const slideStatus = getSlideStatus(page);

    await slide1.focus();
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await expect(slideStatus).toBeEmpty();
  });

  test('should move to the last slide when the focus enters the carousel there', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 5, withFocusableElements: true, rewind: false });
    const [, , , , slide5] = await getSlideElements(page);

    await page.locator('#link-after').focus();
    await page.keyboard.press('Shift+Tab');
    expect(await getActiveElementId(page)).toBe('link-5');
    await waitForSlideToBeActive(slide5);
    await isElementCompletelyInViewport(slide5);
  });

  test('should have correct focus cycle if skip link has focus and is clicked', async ({ page }) => {
    await goto(page, ''); // need to have actual window.location
    await initCarousel(page, { slidesPerPage: 2, withFocusableElements: true, skipLinkTarget: '#link-after' });
    const skipLink = getSkipLink(page);

    await skipLink.focus();
    await page.keyboard.press('Enter');

    expect(await getActiveElementId(page)).toBe('link-after');
  });
});

test.describe('events', () => {
  test('should not emit update event initially', async ({ page }) => {
    await setContentWithDesignSystem(page, '');
    await page.evaluate(() => {
      (document as any).eventCounter = 0;
      const carousel = document.createElement('p-carousel');
      carousel.innerHTML = '<div>Slide 1</div><div>Slide 2</div>';
      carousel.addEventListener('update', () => (document as any).eventCounter++);
      document.body.append(carousel);
    });

    await waitForComponentsReady(page);
    expect(await page.evaluate(() => (document as any).eventCounter)).toBe(0);

    const nextButton = getButtonNext(page);
    await nextButton.click();
    expect(await page.evaluate(() => (document as any).eventCounter)).toBe(1);
  });

  test('should emit update event on slide change', async ({ page }) => {
    await initCarousel(page);
    const host = getHost(page);
    const prevButton = getButtonPrev(page);
    const nextButton = getButtonNext(page);

    await addEventListener(host, 'update');
    expect((await getEventSummary(host, 'update')).counter).toBe(0);

    await nextButton.click();
    expect((await getEventSummary(host, 'update')).counter).toBe(1);

    await prevButton.click();
    expect((await getEventSummary(host, 'update')).counter).toBe(2);
  });

  test('should correctly emit update event after reconnect', async ({ page }) => {
    await initCarousel(page);
    const host = getHost(page);
    const prevButton = getButtonPrev(page);
    const nextButton = getButtonNext(page);

    await addEventListener(host, 'update');

    await reattachElement(host);
    expect((await getEventSummary(host, 'update')).counter).toBe(0);

    await nextButton.click();
    expect((await getEventSummary(host, 'update')).counter).toBe(1);

    await prevButton.click();
    expect((await getEventSummary(host, 'update')).counter).toBe(2);
  });

  // TODO: find a way to test native click behaviour
  test.skip('should emit native events on slotted interactive elements', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 4, slidesPerPage: 1, withFocusableElements: true });
    const getSlottedLink1 = page.locator('#link-1');
    const getSlottedLink2 = page.locator('#link-4');

    await getSlottedLink1.click();
    await getSlottedLink2.click();
  });
});

test.describe('activeSlideIndex', () => {
  skipInBrowsers(['firefox', 'webkit']);

  test('should set active slide correctly on initialization', async ({ page }) => {
    await initCarousel(page, { activeSlideIndex: 2 });
    const [slide1, slide2, slide3] = await getSlideElements(page);

    await isElementNotInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
  });

  test('should slide correctly when changed', async ({ page }) => {
    await initCarousel(page);
    const host = getHost(page);
    const [slide1, slide2, slide3] = await getSlideElements(page);

    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);

    await setProperty(host, 'activeSlideIndex', 1);
    await waitForSlideToBeActive(slide2);
    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await setProperty(host, 'activeSlideIndex', 2);
    await waitForSlideToBeActive(slide3);
    await isElementNotInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);

    await setProperty(host, 'activeSlideIndex', 0);
    await waitForSlideToBeActive(slide1);
    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);
  });

  test('should not cause new lifecycle', async ({ page }) => {
    await initCarousel(page);
    const host = getHost(page);

    const initialStatus = await getLifecycleStatus(page);
    expect(initialStatus.componentDidUpdate['p-button-pure'], 'componentDidUpdate: p-button-pure').toBe(2); // modified after render
    expect(initialStatus.componentDidUpdate.all, 'initial componentDidUpdate: all').toBe(2);
    expect(initialStatus.componentDidLoad.all, 'initial componentDidLoad: all').toBe(5);

    await setProperty(host, 'activeSlideIndex', 1);
    await waitForStencilLifecycle(page);

    const finalStatus = await getLifecycleStatus(page);
    expect(finalStatus.componentDidUpdate['p-button-pure'], 'componentDidUpdate: p-button-pure').toBe(3); // aria and disabled props where modified
    expect(finalStatus.componentDidUpdate.all, 'final componentDidUpdate: all').toBe(3);
    expect(finalStatus.componentDidLoad.all, 'final componentDidLoad: all').toBe(5);
  });

  test('should emit update event', async ({ page }) => {
    await initCarousel(page);
    const host = getHost(page);

    await addEventListener(host, 'update');
    expect((await getEventSummary(host, 'update')).counter).toBe(0);

    await setProperty(host, 'activeSlideIndex', 1);
    expect((await getEventSummary(host, 'update')).counter).toBe(1);
  });

  test('should slide correctly if slides without focusable elements are tabbed for slidesPerPage=1', async ({
    page,
  }) => {
    await initCarousel(page, { slidesPerPage: 1, withFocusableElements: false });
    const [slide1, slide2, slide3] = await getSlideElements(page);

    await slide1.focus();
    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide3);

    await isElementNotInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);
  });

  test('should slide correctly if slides without focusable elements are tabbed for slidesPerPage=2', async ({
    page,
  }) => {
    await initCarousel(page, { amountOfSlides: 6, slidesPerPage: 2, withFocusableElements: false });
    const [slide1, slide2, slide3, slide4] = await getSlideElements(page);

    await slide1.focus();
    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide1);

    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide3);

    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide3);

    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementNotInViewport(slide4);
  });

  test('should slide correctly if slides with focusable elements are tabbed', async ({ page }) => {
    await initCarousel(page, { slidesPerPage: 1, withFocusableElements: true });
    const [slide1, slide2, slide3] = await getSlideElements(page);

    await slide1.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide1);

    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);
  });

  test('should slide correctly if slides with focusable elements are tabbed for slidesPerPage=2', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 4, slidesPerPage: 2, withFocusableElements: true });
    const [slide1, slide2, slide3, slide4] = await getSlideElements(page);

    await slide1.focus();
    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await page.keyboard.press('Tab');

    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide1);

    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementNotInViewport(slide4);

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide3);

    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide3);

    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementNotInViewport(slide4);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide1);

    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);
  });
});

test.describe('lifecycle', () => {
  test('should work without unnecessary round trips on init', async ({ page }) => {
    await initCarousel(page);

    await expect
      .poll(async () => (await getLifecycleStatus(page)).componentDidLoad['p-carousel'], {
        message: 'componentDidLoad: p-carousel',
      })
      .toBe(1);

    await expect
      .poll(async () => (await getLifecycleStatus(page)).componentDidLoad['p-button-pure'], {
        message: 'componentDidLoad: p-button-pure',
      })
      .toBe(2);

    await expect
      .poll(async () => (await getLifecycleStatus(page)).componentDidLoad['p-icon'], {
        message: 'componentDidLoad: p-icon',
      })
      .toBe(2);

    await expect
      .poll(async () => (await getLifecycleStatus(page)).componentDidUpdate['p-button-pure'], {
        message: 'componentDidUpdate: p-button-pure',
      })
      .toBe(2);

    await expect
      .poll(async () => (await getLifecycleStatus(page)).componentDidUpdate.all, {
        message: 'componentDidUpdate: all',
      })
      .toBe(2);

    await expect
      .poll(async () => (await getLifecycleStatus(page)).componentDidLoad.all, {
        message: 'componentDidLoad: all',
      })
      .toBe(5);
  });

  test('should work without unnecessary round trips on btn next click', async ({ page }) => {
    await initCarousel(page);
    const buttonNext = getButtonNext(page);
    await buttonNext.click();

    await waitForStencilLifecycle(page);
    const status = await getLifecycleStatus(page);

    expect(status.componentDidUpdate['p-button-pure'], 'componentDidUpdate: p-button-pure').toBe(3);
    expect(status.componentDidUpdate.all, 'componentDidUpdate: all').toBe(3);
    expect(status.componentDidLoad.all, 'componentDidLoad: all').toBe(5);
  });

  // slides 1, 2 and 3 all resolve to a single page at slidesPerPage=3, so the amount of pages never changes here
  test('should work without unnecessary round trips when slides change without changing the amount of pages', async ({
    page,
  }) => {
    await initCarousel(page, { amountOfSlides: 1, slidesPerPage: 3 });
    const host = getHost(page);
    const { componentDidLoad } = await getLifecycleStatus(page);

    await addSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(2);

    const afterAdd = await getLifecycleStatus(page);
    expect(afterAdd.componentDidUpdate['p-carousel'], 'componentDidUpdate: p-carousel after add').toBe(1);
    expect(afterAdd.componentDidUpdate.all, 'componentDidUpdate: all after add').toBe(1);
    expect(afterAdd.componentDidLoad.all, 'componentDidLoad: all after add').toBe(componentDidLoad.all);

    await removeSlide(host);
    await waitForStencilLifecycle(page);
    await expect(getSlides(page)).toHaveCount(1);

    const afterRemove = await getLifecycleStatus(page);
    expect(afterRemove.componentDidUpdate['p-carousel'], 'componentDidUpdate: p-carousel after remove').toBe(2);
    expect(afterRemove.componentDidUpdate.all, 'componentDidUpdate: all after remove').toBe(2);
    expect(afterRemove.componentDidLoad.all, 'componentDidLoad: all after remove').toBe(componentDidLoad.all);
  });
});

test.describe('rtl mode', () => {
  test('should render with rtl mode enabled', async ({ page }) => {
    await initCarousel(page, { dir: 'rtl' });
    const splide = getSplide(page);
    await expect(splide).toHaveClass(/splide--rtl/);
  });

  test('should move slides on prev button clicks', async ({ page }) => {
    await initCarousel(page, { dir: 'rtl' });
    const buttonPrev = getButtonPrev(page);
    const [slide1, slide2, slide3] = await getSlideElements(page);

    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);

    await buttonPrev.click();
    await waitForSlideToBeActive(slide3);
    await isElementNotInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);

    await buttonPrev.click();
    await waitForSlideToBeActive(slide2);
    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await buttonPrev.click();
    await waitForSlideToBeActive(slide1);
    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);
  });

  test('should move slides on next button clicks', async ({ page }) => {
    await initCarousel(page, { dir: 'rtl' });
    const buttonNext = getButtonNext(page);
    const [slide1, slide2, slide3] = await getSlideElements(page);

    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);

    await buttonNext.click();
    await waitForSlideToBeActive(slide2);
    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementNotInViewport(slide3);

    await buttonNext.click();
    await waitForSlideToBeActive(slide3);
    await isElementNotInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);

    await buttonNext.click();
    await waitForSlideToBeActive(slide1);
    await isElementCompletelyInViewport(slide1);
    await isElementNotInViewport(slide2);
    await isElementNotInViewport(slide3);
  });
});

test.describe('focusOnCenterSlide', () => {
  test('should loop by individual slide and focus last one', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 6, slidesPerPage: 3, activeSlideIndex: 0, focusOnCenterSlide: true });
    const buttonNext = getButtonNext(page);
    const [slide1, slide2, slide3, slide4, slide5, slide6] = await getSlideElements(page);

    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);

    await buttonNext.click({ clickCount: 2 });
    await waitForSlideToBeActive(slide3);
    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);

    await buttonNext.click();
    await waitForSlideToBeActive(slide4);
    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);
    await isElementCompletelyInViewport(slide5);

    await buttonNext.click();
    await waitForSlideToBeActive(slide5);
    await isElementNotInViewport(slide3);
    await isElementCompletelyInViewport(slide4);
    await isElementCompletelyInViewport(slide5);
    await isElementCompletelyInViewport(slide6);

    await buttonNext.click();
    await waitForSlideToBeActive(slide6);
    await isElementNotInViewport(slide3);
    await isElementCompletelyInViewport(slide4);
    await isElementCompletelyInViewport(slide5);
    await isElementCompletelyInViewport(slide6);
  });

  test('should disable the next button on the last slide only when rewind=false', async ({ page }) => {
    await initCarousel(page, { amountOfSlides: 6, slidesPerPage: 3, focusOnCenterSlide: true, rewind: false });
    const buttonNext = getButtonNext(page);
    const slides = await getSlideElements(page);

    // 6 slides with 3 per page are 4 pages, but with focusOnCenterSlide every slide is a position of its own
    for (const slide of slides.slice(1)) {
      await expect(buttonNext).not.toHaveAttribute('aria-disabled');
      await expect(buttonNext).toHaveAccessibleName('Next slide');
      await buttonNext.click();
      await waitForSlideToBeActive(slide);
    }

    await expect(buttonNext).toHaveAttribute('aria-disabled', 'true');
  });

  test('should slide correctly if slides without focusable elements are tabbed for slidesPerPage=3', async ({
    page,
  }) => {
    await initCarousel(page, {
      amountOfSlides: 6,
      slidesPerPage: 3,
      withFocusableElements: false,
      focusOnCenterSlide: true,
    });
    const [slide1, slide2, slide3, slide4, slide5, _slide6] = await getSlideElements(page);

    await slide1.focus();
    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementNotInViewport(slide4);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);
    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementNotInViewport(slide4);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide3);
    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);

    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide4);

    await isElementNotInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);
    await isElementCompletelyInViewport(slide5);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide3);

    await isElementNotInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementCompletelyInViewport(slide4);

    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await waitForSlideToBeActive(slide2);

    await isElementCompletelyInViewport(slide1);
    await isElementCompletelyInViewport(slide2);
    await isElementCompletelyInViewport(slide3);
    await isElementNotInViewport(slide4);
  });
});

test.describe('controls bar', () => {
  test('should render prev/next buttons and pagination within the controls bar below the slides', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });

    await expect(getControls(page)).toBeVisible();
    await expect(getControlPrev(page)).toHaveAccessibleName('Go to last slide');
    await expect(getControlNext(page)).toHaveAccessibleName('Next slide');
    await expect(getBullets(page)).toHaveCount(3);
    await expect(page.locator('p-carousel p-button-pure')).toHaveCount(0);

    const splideBox = await getSplide(page).boundingBox();
    const controlsBox = await getControls(page).boundingBox();
    assertDefined(splideBox);
    assertDefined(controlsBox);
    expect(controlsBox.y).toBeGreaterThanOrEqual(splideBox.y + splideBox.height);
  });

  test('should name prev/next buttons by their content until their aria-label is set', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
    const buttons = page.locator('p-carousel p-button');

    await expect(buttons.first()).toHaveText('Previous slide');
    await expect(buttons.last()).toHaveText('Next slide');

    await setContentWithDesignSystem(
      page,
      `<p-carousel controls-layout="bar" controls-background="frosted" intl="{ prev: 'Vorherige Slide', next: 'Nächste Slide' }">
  <div>Slide 1</div>
  <div>Slide 2</div>
</p-carousel>`
    );
    await expect(buttons.first()).toHaveText('Vorherige Slide');
    await expect(buttons.last()).toHaveText('Nächste Slide');
    await expect(getControlNext(page)).toHaveAccessibleName('Nächste Slide');
  });

  for (const controlsLayout of ['bar', 'rail'] as const) {
    test(`should highlight prev/next buttons on hover unless they are disabled for controlsLayout=${controlsLayout}`, async ({
      page,
    }) => {
      await initCarousel(page, { controlsLayout, controlsBackground: 'surface', rewind: false });
      const buttonPrev = getControlPrev(page);
      const buttonNext = getControlNext(page);
      const transparent = 'rgba(0, 0, 0, 0)';

      expect(await getElementStyle(buttonNext, 'backgroundColor')).toBe(transparent);
      // with a transparent background the blur of the button would draw the surroundings of the bar into it
      expect(await getElementStyle(buttonNext, 'backdropFilter')).toBe('none');

      await buttonNext.hover();
      await expect.poll(() => getElementStyle(buttonNext, 'backgroundColor')).not.toBe(transparent);

      // disabled on the first slide
      const backgroundPrev = await getElementStyle(buttonPrev, 'backgroundColor');
      await buttonPrev.hover();
      await expect.poll(() => getElementStyle(buttonNext, 'backgroundColor')).toBe(transparent);
      expect(await getElementStyle(buttonPrev, 'backgroundColor')).toBe(backgroundPrev);
    });
  }

  test('should give a bullet the color of the bullet of the current page on hover', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'surface' });
    const bullets = getBullets(page);
    const getColor = (bullet: Locator): Promise<string> =>
      getElementStyle(bullet, 'backgroundColor', { pseudo: '::before' });
    const activeColor = await getColor(bullets.nth(0));
    const color = await getColor(bullets.nth(1));

    expect(color).not.toBe(activeColor);

    await bullets.nth(1).hover();
    await expect.poll(() => getColor(bullets.nth(1))).toBe(activeColor);
    // only its color changes
    expect(await getElementStyle(bullets.nth(1), 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    await expect(bullets.nth(1)).toHaveClass('bullet');

    await bullets.nth(0).hover();
    await expect.poll(() => getColor(bullets.nth(1))).toBe(color);
    expect(await getColor(bullets.nth(0))).toBe(activeColor);
  });

  test('should have the same height with and without rail, with the controls inset by the rail', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
    const host = getHost(page);
    const controls = getControls(page);
    // rounded, since the height of the button derives from the ex unit, which Firefox resolves to a fraction of a pixel
    const getHeight = async (locator: Locator): Promise<number> => {
      const box = await locator.boundingBox();
      assertDefined(box);
      return Math.round(box.height);
    };

    for (const [compact, height, inset] of [
      [false, 56, 4],
      [true, 36, 3],
    ] as const) {
      // polls for the height that changes, since the styles are applied with the next render
      await setProperty(host, 'compact', compact);
      await setProperty(host, 'controlsLayout', 'bar');
      await expect.poll(() => getHeight(getControlNext(page))).toBe(height);
      expect(await getHeight(controls)).toBe(height);

      await setProperty(host, 'controlsLayout', 'rail');
      await expect.poll(() => getHeight(getControlNext(page))).toBe(height - 2 * inset);
      expect(await getHeight(controls)).toBe(height);
      // without a padding of its own, so that the buttons are close to it
      expect(await getElementStyle(getPagination(page), 'padding')).toBe('0px');
    }
  });

  test('should render header for its content only', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted', heading: '' });
    const host = getHost(page);

    await expect(getHeader(page)).toHaveCount(0);

    await setProperty(host, 'heading', 'Some heading');
    await waitForStencilLifecycle(page);
    await expect(getHeader(page)).toHaveText('Some heading');

    await setProperty(host, 'heading', undefined);
    await waitForStencilLifecycle(page);
    await expect(getHeader(page)).toHaveCount(0);
  });

  test('should not render controls bar when there is only one page', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted', amountOfSlides: 1 });

    await expect(getControls(page)).toHaveCount(0);
  });

  test('should render prev/next buttons without pagination within the controls bar', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted', pagination: false });

    await expect(getControlPrev(page)).toBeVisible();
    await expect(getControlNext(page)).toBeVisible();
    await expect(getBullets(page)).toHaveCount(0);
  });

  test('should move slides on prev/next button clicks', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
    const [slide1, slide2, slide3] = await getSlideElements(page);

    await getControlNext(page).click();
    await waitForSlideToBeActive(slide2);
    await isElementCompletelyInViewport(slide2);

    await getControlPrev(page).click();
    await waitForSlideToBeActive(slide1);

    await getControlPrev(page).click();
    await waitForSlideToBeActive(slide3);
    await isElementCompletelyInViewport(slide3);
  });

  test('should disable prev/next buttons on first/last slide when rewind=false', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted', rewind: false });
    const [, slide2, slide3] = await getSlideElements(page);

    await expect(getControlPrev(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(getControlNext(page)).not.toHaveAttribute('aria-disabled');

    await getControlNext(page).click();
    await waitForSlideToBeActive(slide2);
    await getControlNext(page).click();
    await waitForSlideToBeActive(slide3);

    await expect(getControlPrev(page)).not.toHaveAttribute('aria-disabled');
    await expect(getControlNext(page)).toHaveAttribute('aria-disabled', 'true');
  });

  test('should render bullets as labelled buttons with a minimum target size of 24px', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
    const bullets = getBullets(page);

    await expect(page.getByRole('button', { name: 'Go to page 1' })).toHaveAttribute('aria-current', 'true');
    await expect(page.getByRole('button', { name: 'Go to page 2' })).not.toHaveAttribute('aria-current');
    await expect(page.getByRole('button', { name: 'Go to page 3' })).not.toHaveAttribute('aria-current');

    for (const bullet of await bullets.all()) {
      const box = await bullet.boundingBox();
      assertDefined(box);
      expect(box.width).toBeGreaterThanOrEqual(24);
      expect(box.height).toBeGreaterThanOrEqual(24);
    }
  });

  test('should label bullets by slide when focusOnCenterSlide=true and by intl', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted', focusOnCenterSlide: true });
    await expect(getBullets(page).first()).toHaveAccessibleName('Go to slide 1');

    await setContentWithDesignSystem(
      page,
      `<p-carousel controls-layout="bar" controls-background="frosted" pagination="true" intl="{ pageX: 'Gehe zu Seite %s' }">
  <div>Slide 1</div>
  <div>Slide 2</div>
</p-carousel>`
    );
    await expect(getBullets(page).first()).toHaveAccessibleName('Gehe zu Seite 1');
  });

  test('should update bullets on prev/next button clicks', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
    const bullets = getBullets(page);

    await expect(bullets.nth(0)).toHaveClass('bullet bullet--active');

    await getControlNext(page).click();
    await expect(bullets.nth(0)).toHaveClass('bullet');
    await expect(bullets.nth(1)).toHaveClass('bullet bullet--active');
    await expect(bullets.nth(1)).toHaveAttribute('aria-current', 'true');

    await getControlPrev(page).click();
    await expect(bullets.nth(0)).toHaveClass('bullet bullet--active');
    await expect(bullets.nth(1)).not.toHaveAttribute('aria-current');
  });

  test('should navigate to slide when bullet is clicked or activated by keyboard', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
    const bullets = getBullets(page);
    const [slide1, slide2, slide3] = await getSlideElements(page);

    await bullets.nth(2).click();
    await waitForSlideToBeActive(slide3);

    await bullets.nth(0).click();
    await waitForSlideToBeActive(slide1);

    await bullets.nth(1).focus();
    await page.keyboard.press('Enter');
    await waitForSlideToBeActive(slide2);
    await expect(bullets.nth(1)).toBeFocused();
  });

  test('should only show the bullets around the active one when there are more than 5 pages', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted', amountOfSlides: 8 });
    const bullets = getBullets(page);
    const slides = await getSlideElements(page);

    await expect(bullets).toHaveCount(8);
    await expect(page.getByRole('button', { name: /Go to page/ })).toHaveCount(5);
    await expect(bullets.nth(4)).toHaveClass('bullet bullet--infinite');
    await expect(bullets.nth(5)).toBeHidden();

    await bullets.nth(4).click();
    await waitForSlideToBeActive(slides[4]);

    await expect(page.getByRole('button', { name: /Go to page/ })).toHaveCount(5);
    await expect(bullets.nth(1)).toBeHidden();
    await expect(bullets.nth(2)).toHaveClass('bullet bullet--infinite');
    await expect(bullets.nth(4)).toHaveClass('bullet bullet--active');
    await expect(bullets.nth(6)).toHaveClass('bullet bullet--infinite');
    await expect(bullets.nth(7)).toBeHidden();
  });

  test('should update bullets when slides are added or removed', async ({ page }) => {
    await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
    const host = getHost(page);
    const bullets = getBullets(page);

    await addSlide(host);
    await waitForStencilLifecycle(page);
    await expect(bullets).toHaveCount(4);
    await expect(bullets.nth(3)).toHaveAccessibleName('Go to page 4');

    await removeSlide(host);
    await removeSlide(host);
    await waitForStencilLifecycle(page);
    await expect(bullets).toHaveCount(2);
  });

  test('should switch between the controls bar and the buttons above the slides', async ({ page }) => {
    await initCarousel(page);
    const host = getHost(page);
    const [, slide2, slide3] = await getSlideElements(page);

    await expect(getControls(page)).toHaveCount(0);

    await setProperty(host, 'controlsLayout', 'bar');
    await waitForStencilLifecycle(page);
    await expect(getBullets(page)).toHaveCount(3);
    await expect(page.locator('p-carousel p-button-pure')).toHaveCount(0);
    await getControlNext(page).click();
    await waitForSlideToBeActive(slide2);
    await expect(getBullets(page).nth(1)).toHaveClass('bullet bullet--active');

    await setProperty(host, 'controlsLayout', 'header');
    await waitForStencilLifecycle(page);
    await expect(getControls(page)).toHaveCount(0);
    await expect(getPagination(page).locator('span')).toHaveCount(3);
    await getButtonNext(page).click();
    await waitForSlideToBeActive(slide3);
  });

  test('should keep the buttons above the slides with the header layout, whatever the other props of the controls are', async ({
    page,
  }) => {
    await setContentWithDesignSystem(
      page,
      `<p-carousel controls-background="surface" compact="true" sticky="true" pagination="true">
  <div>Slide 1</div>
  <div>Slide 2</div>
  <div>Slide 3</div>
</p-carousel>`
    );

    await expect(getButtonNext(page)).toBeVisible();
    await expect(getPagination(page).locator('span')).toHaveCount(3);
    await expect(page.locator('p-carousel p-button')).toHaveCount(0);
    await expect(getControls(page)).toHaveCount(0);
    // neither the area the controls bar sticks within nor the element that marks its end
    await expect(page.locator('p-carousel .body > *')).toHaveCount(2);
  });

  test.describe('sticky', () => {
    // slides higher than the viewport, below content of the same height
    const initHighCarousel = async (page: Page, attrs = 'sticky="true"'): Promise<void> => {
      await page.setViewportSize({ width: 1000, height: 400 });
      await setContentWithDesignSystem(
        page,
        `<div style="height: 400px"></div>
<p-carousel controls-layout="bar" controls-background="frosted" pagination="true" ${attrs}>
  <div style="height: 800px">Slide 1</div>
  <div style="height: 800px">Slide 2</div>
</p-carousel>
<div style="height: 1000px"></div>`
      );
    };
    const getBox = async (locator: Locator): Promise<{ top: number; bottom: number }> => {
      const box = await locator.boundingBox();
      assertDefined(box);
      return { top: box.y, bottom: box.y + box.height };
    };
    // scrolls until the start of the slides is at the given position of the viewport
    const scrollSlidesTo = (page: Page, top: number): Promise<void> =>
      getSplide(page).evaluate(
        (el, top) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - top),
        top
      );

    test('should stick to the bottom of the viewport until the end of the carousel is visible', async ({ page }) => {
      await initHighCarousel(page);
      const controls = getControls(page);

      // floats above the slides
      await scrollSlidesTo(page, 0);
      expect((await getBox(controls)).bottom).toBe(400 - 32);
      expect((await getBox(controls)).bottom).toBeLessThan((await getBox(getSplide(page))).bottom);
      expect(await isPaintedOnTop(controls)).toBe(true);

      // stays below the slides once the end of the carousel is visible
      await scrollSlidesTo(page, -700);
      expect((await getBox(controls)).bottom).toBeLessThan(400 - 32);
      expect((await getBox(controls)).bottom).toBe((await getBox(getHost(page))).bottom);
    });

    test('should keep its distance to the start of the slides while only their start is visible', async ({ page }) => {
      await initHighCarousel(page);
      const controls = getControls(page);
      const [slide1] = await getSlideElements(page);

      // too little of the slides is visible for the bar to stick to the bottom of the viewport
      for (const top of [390, 350, 320]) {
        await scrollSlidesTo(page, top);
        expect((await getBox(controls)).top - (await getBox(slide1)).top).toBeCloseTo(16, 0);
      }

      await scrollSlidesTo(page, 200);
      expect((await getBox(controls)).bottom).toBe(400 - 32);
    });

    test('should stay below the slides without sticky', async ({ page }) => {
      await initHighCarousel(page, '');
      const controls = getControls(page);

      await scrollSlidesTo(page, 0);
      await expect(controls).not.toBeInViewport();
      expect((await getBox(controls)).bottom).toBe((await getBox(getHost(page))).bottom);
    });

    test('should have the same position below the slides with and without sticky', async ({ page }) => {
      await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
      const host = getHost(page);
      const controls = getControls(page);
      const box = await controls.boundingBox();

      await setProperty(host, 'sticky', true);
      await waitForStencilLifecycle(page);
      await expect.poll(() => getElementStyle(controls, 'position')).toBe('sticky');
      expect(await controls.boundingBox()).toEqual(box);
    });
  });

  test.describe('color scheme', () => {
    // slides higher than the viewport, so that the controls bar floats above them
    const initFloatingControls = async (
      page: Page,
      colorSchemes: string[],
      attrs = 'controls-background="frosted"'
    ): Promise<void> => {
      await page.setViewportSize({ width: 1000, height: 400 });
      await setContentWithDesignSystem(
        page,
        `<p-carousel controls-layout="bar" ${attrs} sticky="true" rewind="true">
  ${colorSchemes
    .map((colorScheme, i) => `<div style="height: 800px; color-scheme: ${colorScheme}">Slide ${i + 1}</div>`)
    .join('\n  ')}
</p-carousel>
<div style="height: 1000px"></div>`
      );
    };
    const getColorScheme = (locator: Locator): Promise<string> => getElementStyle(locator, 'colorScheme');

    test('should take over the color scheme of the slide the controls bar floats above', async ({ page }) => {
      await initFloatingControls(page, ['dark', 'light']);
      const controls = getControls(page);
      const [, slide2] = await getSlideElements(page);
      const pageColorScheme = await getColorScheme(getHost(page));

      await expect.poll(() => getColorScheme(controls)).toBe('dark');

      await getControlNext(page).click();
      await waitForSlideToBeActive(slide2);
      await expect.poll(() => getColorScheme(controls)).toBe('light');

      // below the slides once the end of the carousel is visible
      await page.evaluate(() => window.scrollTo(0, 800));
      await expect.poll(() => getColorScheme(controls)).toBe(pageColorScheme);

      await page.evaluate(() => window.scrollTo(0, 0));
      await expect.poll(() => getColorScheme(controls)).toBe('light');
    });

    test('should take over the color scheme of a slide that follows the page', async ({ page }) => {
      await initFloatingControls(page, ['inherit', 'dark']);
      const controls = getControls(page);
      const [, slide2] = await getSlideElements(page);
      const pageColorScheme = await getColorScheme(getHost(page));

      await getControlNext(page).click();
      await waitForSlideToBeActive(slide2);
      await expect.poll(() => getColorScheme(controls)).toBe('dark');

      await getControlPrev(page).click();
      await expect.poll(() => getColorScheme(controls)).toBe(pageColorScheme);
    });

    test('should follow the page when its color scheme changes while the controls bar floats above a slide that follows it', async ({
      page,
    }) => {
      await initFloatingControls(page, ['inherit', 'dark']);
      const controls = getControls(page);

      await page.evaluate(() => {
        document.documentElement.style.colorScheme = 'light';
      });
      await expect.poll(() => getColorScheme(controls)).toBe('light');

      await page.evaluate(() => {
        document.documentElement.style.colorScheme = 'dark';
      });
      await expect.poll(() => getColorScheme(controls)).toBe('dark');
    });

    test('should only take over the color scheme if all slides below the controls bar have the same', async ({
      page,
    }) => {
      await initFloatingControls(
        page,
        ['dark', 'light', 'dark', 'dark'],
        'controls-background="frosted" slides-per-page="2"'
      );
      const controls = getControls(page);
      const [, , slide3] = await getSlideElements(page);
      const pageColorScheme = await getColorScheme(getHost(page));

      await expect(controls).toBeVisible();
      await page.waitForTimeout(100); // nothing to wait for, since the color scheme is the one of the page before as well
      expect(await getColorScheme(controls)).toBe(pageColorScheme);

      await getControlNext(page).click();
      await getControlNext(page).click();
      await waitForSlideToBeActive(slide3);
      await expect.poll(() => getColorScheme(controls)).toBe('dark');
    });

    test('should prefer the color scheme set by --p-carousel-prev-next-color-scheme', async ({ page }) => {
      await initFloatingControls(page, ['dark', 'dark']);
      const controls = getControls(page);

      await expect.poll(() => getColorScheme(controls)).toBe('dark');

      await getHost(page).evaluate((host) => host.style.setProperty('--p-carousel-prev-next-color-scheme', 'light'));
      expect(await getColorScheme(controls)).toBe('light');
    });

    test('should not take over the color scheme without sticky', async ({ page }) => {
      await initFloatingControls(page, ['dark', 'dark']);
      const host = getHost(page);
      const controls = getControls(page);
      const pageColorScheme = await getColorScheme(host);

      await expect.poll(() => getColorScheme(controls)).toBe('dark');

      await setProperty(host, 'sticky', false);
      await waitForStencilLifecycle(page);
      await expect.poll(() => getColorScheme(controls)).toBe(pageColorScheme);

      await setProperty(host, 'sticky', true);
      await waitForStencilLifecycle(page);
      await expect.poll(() => getColorScheme(controls)).toBe('dark');
    });

    test('should not take over the color scheme unless controlsBackground is frosted', async ({ page }) => {
      await initFloatingControls(page, ['dark', 'dark']);
      const host = getHost(page);
      const controls = getControls(page);
      const pageColorScheme = await getColorScheme(host);

      await expect.poll(() => getColorScheme(controls)).toBe('dark');

      await setProperty(host, 'controlsBackground', 'surface');
      await waitForStencilLifecycle(page);
      expect(await getColorScheme(controls)).toBe(pageColorScheme);

      await setProperty(host, 'controlsBackground', 'frosted');
      await waitForStencilLifecycle(page);
      await expect.poll(() => getColorScheme(controls)).toBe('dark');
    });
  });

  test.describe('focus behavior', () => {
    skipInBrowsers(['firefox', 'webkit']);

    test('should have correct focus cycle', async ({ page }) => {
      await initCarousel(page, {
        controlsLayout: 'bar',
        controlsBackground: 'frosted',
        amountOfSlides: 2,
        withFocusableElements: true,
        heading: '',
      });
      const host = getHost(page);

      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('link-before');

      // the controls precede the slides, as the buttons of the header layout do
      await page.keyboard.press('Tab');
      await expect(getControlPrev(page)).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(getBullets(page).nth(0)).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(getBullets(page).nth(1)).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(getControlNext(page)).toBeFocused();

      await page.keyboard.press('Tab');
      expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide01');

      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('link-1');

      await page.keyboard.press('Tab');
      expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide02');

      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('link-2');

      await page.keyboard.press('Tab');
      expect(await getActiveElementId(page)).toBe('link-after');
    });

    test('should skip hidden bullets in focus cycle', async ({ page }) => {
      await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted', amountOfSlides: 8 });
      const bullets = getBullets(page);

      await bullets.nth(4).focus();
      await page.keyboard.press('Tab');

      await expect(getControlNext(page)).toBeFocused();
    });

    test('should focus the active slide if next button is clicked and then tabbed', async ({ page }) => {
      await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'frosted' });
      const host = getHost(page);
      const [slide1, slide2] = await getSlideElements(page);

      await getControlNext(page).focus();
      await page.keyboard.press('Enter');
      await waitForSlideToBeActive(slide2);
      await page.keyboard.press('Tab');

      expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide02');
      await waitForSlideToBeActive(slide2);
      await isElementCompletelyInViewport(slide2);
      await isElementNotInViewport(slide1);
    });

    test('should focus the active slide if the last visible bullet is tabbed while prev/next buttons are missing', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 480, height: 600 }); // the buttons of the edges layout are hidden
      await initCarousel(page, { controlsLayout: 'edges', activeSlideIndex: 2 });
      const host = getHost(page);
      const [, , slide3] = await getSlideElements(page);
      await waitForSlideToBeActive(slide3);

      await getBullets(page).nth(2).focus();
      await page.keyboard.press('Tab');

      expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide03');
      await isElementCompletelyInViewport(slide3);
    });

    test('should move to the last slide when the focus enters the carousel there', async ({ page }) => {
      await initCarousel(page, {
        controlsLayout: 'bar',
        controlsBackground: 'frosted',
        amountOfSlides: 5,
        withFocusableElements: true,
        rewind: false,
        heading: '',
      });
      const [, , , , slide5] = await getSlideElements(page);

      await page.locator('#link-after').focus();
      await page.keyboard.press('Shift+Tab');
      expect(await getActiveElementId(page)).toBe('link-5');
      await waitForSlideToBeActive(slide5);
      await isElementCompletelyInViewport(slide5);
    });
  });

  test.describe('skip link', () => {
    const getSkipLinkHost = (page: Page) => page.locator('p-carousel .skip-link');
    const initCarouselWithSkipLink = (page: Page, attrs = 'controls-layout="bar" controls-background="surface"') =>
      setContentWithDesignSystem(
        page,
        `<a id="link-before" href="#">Link before</a>
<p-carousel pagination="true" skip-link-target="#link-after" ${attrs}>
  <div style="height: 200px">Slide 1</div>
  <div style="height: 200px">Slide 2</div>
  <div style="height: 200px">Slide 3</div>
</p-carousel>
<a id="link-after" href="#">Link after</a>`
      );

    test('should render the skip link above the start of the slides instead of within a header', async ({ page }) => {
      await initCarouselWithSkipLink(page);
      const skipLinkHost = getSkipLinkHost(page);
      const [slide1] = await getSlideElements(page);

      await expect(getHeader(page)).toHaveCount(0);
      await expect(page.locator('p-carousel .body > .skip-link')).toHaveCount(1);
      expect(await getElementStyle(skipLinkHost, 'opacity')).toBe('0');

      await getSkipLink(page).focus();
      expect(await getElementStyle(skipLinkHost, 'opacity')).toBe('1');
      await expect(skipLinkHost).toHaveText('Skip carousel entries');

      const skipLinkBox = await skipLinkHost.boundingBox();
      const slideBox = await slide1.boundingBox();
      assertDefined(skipLinkBox);
      assertDefined(slideBox);
      expect(skipLinkBox.x - slideBox.x).toBe(16);
      expect(skipLinkBox.y - slideBox.y).toBe(16);
    });

    test('should be painted above the slides and the prev button of the edges layout', async ({ page }) => {
      await initCarouselWithSkipLink(page, 'controls-background="surface" controls-layout="edges"');
      await page.locator('p-carousel > div').evaluateAll((slides) => {
        for (const slide of slides) {
          (slide as HTMLElement).style.height = '80px'; // low enough for the button to reach the skip link
        }
      });

      await getSkipLink(page).focus();
      expect(await isPaintedOnTop(getSkipLinkHost(page))).toBe(true);
    });

    test('should be shown on viewports smaller than breakpoint s', async ({ page }) => {
      await page.setViewportSize({ width: 480, height: 600 });
      await initCarouselWithSkipLink(page, 'controls-background="frosted" controls-layout="edges"');

      await getSkipLink(page).focus();
      await expect(getSkipLink(page)).toBeInViewport({ ratio: 1 });
      expect(await getElementStyle(getSkipLinkHost(page), 'opacity')).toBe('1');
    });

    test('should stay next to the buttons above the slides with the header layout', async ({ page }) => {
      await initCarouselWithSkipLink(page, '');

      await expect(page.locator('p-carousel .nav > .skip-link')).toHaveCount(1);
      await expect(page.locator('p-carousel .body > .skip-link')).toHaveCount(0);
    });

    test.describe('focus behavior', () => {
      skipInBrowsers(['firefox', 'webkit']);

      test('should come before the controls in the focus cycle and move the focus to its target', async ({ page }) => {
        await goto(page, ''); // need to have actual window.location
        await initCarouselWithSkipLink(page);

        await page.keyboard.press('Tab');
        expect(await getActiveElementId(page)).toBe('link-before');

        await page.keyboard.press('Tab');
        await expect(getSkipLink(page)).toBeFocused();

        await page.keyboard.press('Tab');
        await expect(getControlPrev(page)).toBeFocused();

        await page.keyboard.press('Shift+Tab');
        await expect(getSkipLink(page)).toBeFocused();

        await page.keyboard.press('Enter');
        expect(await getActiveElementId(page)).toBe('link-after');
      });
    });
  });

  test.describe('edges layout', () => {
    type Box = { left: number; right: number; top: number; bottom: number; centerY: number };
    const getBox = async (locator: Locator): Promise<Box> => {
      const box = await locator.boundingBox();
      assertDefined(box);
      return {
        left: box.x,
        right: box.x + box.width,
        top: box.y,
        bottom: box.y + box.height,
        centerY: box.y + box.height / 2,
      };
    };
    const initEdgesCarousel = (page: Page, attrs = 'controls-background="surface"') =>
      setContentWithDesignSystem(
        page,
        `<p-carousel controls-layout="edges" ${attrs.includes('pagination=') ? '' : 'pagination="true"'} ${attrs}>
  <div style="height: 200px">Slide 1</div>
  <div style="height: 200px">Slide 2</div>
  <div style="height: 200px">Slide 3</div>
</p-carousel>`
      );

    test('should render prev/next buttons vertically centered above the slides and the pagination below them', async ({
      page,
    }) => {
      await initEdgesCarousel(page);
      const [slide1, slide2] = await getSlideElements(page);

      await expect(getEdgePrev(page)).toHaveAccessibleName('Go to last slide');
      await expect(getEdgePrev(page)).toBeDisabled();
      await expect(getEdgeNext(page)).toHaveAccessibleName('Next slide');
      await expect(getControls(page).locator('p-button')).toHaveCount(0);
      await expect(getBullets(page)).toHaveCount(3);
      await expect(page.locator('p-carousel p-button-pure')).toHaveCount(0);

      const slideBox = await getBox(slide1);
      const prevBox = await getBox(getEdgePrev(page));
      const nextBox = await getBox(getEdgeNext(page));
      const controlsBox = await getBox(getControls(page));

      expect(prevBox.centerY).toBeCloseTo(slideBox.centerY, 0);
      expect(nextBox.centerY).toBeCloseTo(slideBox.centerY, 0);
      expect(prevBox.left - slideBox.left).toBe(16);
      expect(slideBox.right - nextBox.right).toBe(16);
      expect(controlsBox.top).toBeGreaterThanOrEqual(slideBox.bottom);

      await getEdgeNext(page).click();
      await waitForSlideToBeActive(slide2);
      await expect(getBullets(page).nth(1)).toHaveClass('bullet bullet--active');

      await getEdgePrev(page).click();
      await waitForSlideToBeActive(slide1);
    });

    test('should place the prev button at the end and the next button at the start in rtl mode', async ({ page }) => {
      await initEdgesCarousel(page, 'controls-background="surface" dir="rtl"');
      const [slide1] = await getSlideElements(page);

      const slideBox = await getBox(slide1);
      expect(slideBox.right - (await getBox(getEdgePrev(page))).right).toBe(16);
      expect((await getBox(getEdgeNext(page))).left - slideBox.left).toBe(16);
    });

    test('should hide prev/next buttons on viewports smaller than breakpoint s', async ({ page }) => {
      await page.setViewportSize({ width: 759, height: 600 });
      await initEdgesCarousel(page);

      await expect(getBullets(page).first()).toBeVisible();
      await expect(getEdgePrev(page)).toBeHidden();
      await expect(getEdgeNext(page)).toBeHidden();

      await page.setViewportSize({ width: 760, height: 600 });
      await expect(getEdgePrev(page)).toBeVisible();
      await expect(getEdgeNext(page)).toBeVisible();
    });

    test('should render no controls bar without pagination', async ({ page }) => {
      await initEdgesCarousel(page, 'controls-background="frosted" sticky="true" pagination="false"');

      await expect(getEdgeNext(page)).toBeVisible();
      await expect(getControls(page)).toHaveCount(0);
    });

    test('should leave no room for the controls bar where a breakpoint customizable pagination is hidden', async ({
      page,
    }) => {
      await setContentWithDesignSystem(
        page,
        `<p-carousel controls-layout="edges" pagination="{ base: false, m: true }">
  <div style="height: 200px">Slide 1</div>
  <div style="height: 200px">Slide 2</div>
</p-carousel>`
      );
      const getHostHeight = async (): Promise<number> => {
        const box = await getHost(page).boundingBox();
        assertDefined(box);
        return box.height;
      };

      await page.setViewportSize({ width: 1300, height: 600 });
      await expect(getBullets(page).first()).toBeVisible();
      expect(await getHostHeight()).toBeGreaterThan(200);

      await page.setViewportSize({ width: 800, height: 600 });
      await expect(getControls(page)).toBeHidden();
      expect(await getHostHeight()).toBe(200);
    });

    test('should give the pagination and the buttons a background of their own', async ({ page }) => {
      await initEdgesCarousel(page, 'controls-background="surface"');
      const controls = getControls(page);
      const surface = await getElementStyle(page.locator('p-carousel .pagination'), 'backgroundColor');

      expect(await getElementStyle(controls, 'padding')).toBe('0px');
      expect(surface).not.toBe('rgba(0, 0, 0, 0)');
      expect(await getElementStyle(page.locator('p-carousel .control--next'), 'backgroundColor')).toBe(surface);
    });

    test('should switch between the bar and the edges layout', async ({ page }) => {
      await initCarousel(page, { controlsLayout: 'bar', controlsBackground: 'surface', rewind: false });
      const host = getHost(page);
      const [, slide2, slide3] = await getSlideElements(page);

      await getControlNext(page).click();
      await waitForSlideToBeActive(slide2);

      await setProperty(host, 'controlsLayout', 'edges');
      await waitForStencilLifecycle(page);
      await expect(getControls(page).locator('p-button')).toHaveCount(0);
      await expect(getBullets(page)).toHaveCount(3);
      await expect(getBullets(page).nth(1)).toHaveClass('bullet bullet--active');
      await expect(getEdgePrev(page)).toBeEnabled();

      await getEdgeNext(page).click();
      await waitForSlideToBeActive(slide3);
      await expect(getEdgeNext(page)).toBeDisabled();
      await expect(page.locator('p-carousel .control--next')).toHaveClass(/control--disabled/);

      await setProperty(host, 'controlsLayout', 'bar');
      await waitForStencilLifecycle(page);
      await expect(page.locator('p-carousel .stage p-button')).toHaveCount(0);
      await expect(getBullets(page).nth(2)).toHaveClass('bullet bullet--active');
      await expect(getControlNext(page)).toBeDisabled();

      await getControlPrev(page).click();
      await waitForSlideToBeActive(slide2);
      await expect(getControlNext(page)).toBeEnabled();
    });

    test.describe('sticky', () => {
      // slides higher than the viewport, below content of the same height
      const initHighCarousel = async (page: Page, attrs = 'sticky="true"'): Promise<void> => {
        await page.setViewportSize({ width: 1000, height: 400 });
        await setContentWithDesignSystem(
          page,
          `<div style="height: 400px"></div>
<p-carousel controls-background="surface" controls-layout="edges" pagination="true" ${attrs}>
  <div style="height: 800px">Slide 1</div>
  <div style="height: 800px">Slide 2</div>
</p-carousel>
<div style="height: 1000px"></div>`
        );
      };
      // scrolls until the start of the slides is at the given position of the viewport
      const scrollSlidesTo = (page: Page, top: number): Promise<void> =>
        getSplide(page).evaluate(
          (el, top) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - top),
          top
        );

      test('should keep prev/next buttons within the viewport while the slides are higher', async ({ page }) => {
        await initHighCarousel(page);
        const prev = getEdgePrev(page);
        const next = getEdgeNext(page);
        const [slide1] = await getSlideElements(page);

        // the center of the slides is below the viewport
        await scrollSlidesTo(page, 0);
        expect((await getBox(prev)).bottom).toBe(400 - 32);
        expect((await getBox(next)).bottom).toBe(400 - 32);
        expect((await getBox(getControls(page))).bottom).toBe(400 - 32);
        expect(await isPaintedOnTop(page.locator('p-carousel .control--prev'))).toBe(true);
        expect(await isPaintedOnTop(page.locator('p-carousel .control--next'))).toBe(true);
        expect(await isPaintedOnTop(getControls(page))).toBe(true);

        // the center of the slides is within the viewport
        await scrollSlidesTo(page, -200);
        expect((await getBox(prev)).centerY).toBeCloseTo((await getBox(slide1)).centerY, 0);

        // the center of the slides is above the viewport
        await scrollSlidesTo(page, -600);
        expect((await getBox(prev)).top).toBe(32);
        expect((await getBox(next)).top).toBe(32);
      });

      test('should keep the distance to the start and the end of the slides', async ({ page }) => {
        await initHighCarousel(page);
        const prev = getEdgePrev(page);
        const [slide1] = await getSlideElements(page);

        // only the start of the slides is visible
        await scrollSlidesTo(page, 350);
        expect((await getBox(prev)).top - (await getBox(slide1)).top).toBe(16);
        expect((await getBox(getControls(page))).top - (await getBox(slide1)).top).toBeCloseTo(16, 0);

        // only the end of the slides is visible
        await scrollSlidesTo(page, -760);
        expect((await getBox(slide1)).bottom - (await getBox(prev)).bottom).toBe(16);
      });

      test('should stay at the center of the slides without sticky', async ({ page }) => {
        await initHighCarousel(page, '');
        const [slide1] = await getSlideElements(page);

        await scrollSlidesTo(page, 100);
        await expect(getEdgePrev(page)).not.toBeInViewport();
        expect((await getBox(getEdgePrev(page))).centerY).toBeCloseTo((await getBox(slide1)).centerY, 0);
      });
    });

    test.describe('color scheme', () => {
      const getColorScheme = (locator: Locator): Promise<string> => getElementStyle(locator, 'colorScheme');
      const initColoredCarousel = (page: Page, colorSchemes: string[], attrs = 'controls-background="frosted"') =>
        setContentWithDesignSystem(
          page,
          `<p-carousel controls-layout="edges" pagination="true" rewind="true" ${attrs}>
  ${colorSchemes
    .map((colorScheme, i) => `<div style="height: 200px; color-scheme: ${colorScheme}">Slide ${i + 1}</div>`)
    .join('\n  ')}
</p-carousel>`
        );

      test('should take over the color scheme of the slide a frosted button is above, unlike the controls bar', async ({
        page,
      }) => {
        await initColoredCarousel(page, ['dark', 'light']);
        const [, slide2] = await getSlideElements(page);
        const pageColorScheme = await getColorScheme(getHost(page));

        await expect.poll(() => getColorScheme(getEdgePrev(page))).toBe('dark');
        await expect.poll(() => getColorScheme(getEdgeNext(page))).toBe('dark');
        expect(await getColorScheme(getControls(page))).toBe(pageColorScheme);

        await getEdgeNext(page).click();
        await waitForSlideToBeActive(slide2);
        await expect.poll(() => getColorScheme(getEdgePrev(page))).toBe('light');
        await expect.poll(() => getColorScheme(getEdgeNext(page))).toBe('light');
      });

      test('should keep the color scheme of the slide below a frosted button after reconnect', async ({ page }) => {
        await initColoredCarousel(page, ['dark', 'light']);
        await expect.poll(() => getColorScheme(getEdgePrev(page))).toBe('dark');

        await reattachElement(getHost(page));
        await waitForStencilLifecycle(page);
        await expect.poll(() => getColorScheme(getEdgePrev(page))).toBe('dark');
        await expect.poll(() => getColorScheme(getEdgeNext(page))).toBe('dark');
      });

      test('should take over the color scheme for each button on its own', async ({ page }) => {
        await initColoredCarousel(
          page,
          ['dark', 'light', 'dark', 'light'],
          'controls-background="frosted" slides-per-page="2"'
        );

        await expect.poll(() => getColorScheme(getEdgePrev(page))).toBe('dark');
        await expect.poll(() => getColorScheme(getEdgeNext(page))).toBe('light');
      });

      test('should prefer the color scheme set by --p-carousel-prev-next-color-scheme', async ({ page }) => {
        await initColoredCarousel(page, ['dark', 'dark']);

        await expect.poll(() => getColorScheme(getEdgeNext(page))).toBe('dark');

        await getHost(page).evaluate((host) => host.style.setProperty('--p-carousel-prev-next-color-scheme', 'light'));
        expect(await getColorScheme(getEdgeNext(page))).toBe('light');
      });

      test('should not take over the color scheme unless controlsBackground is frosted', async ({ page }) => {
        await initColoredCarousel(page, ['dark', 'dark']);
        const host = getHost(page);
        const pageColorScheme = await getColorScheme(host);

        await expect.poll(() => getColorScheme(getEdgeNext(page))).toBe('dark');

        await setProperty(host, 'controlsBackground', 'surface');
        await waitForStencilLifecycle(page);
        expect(await getColorScheme(getEdgeNext(page))).toBe(pageColorScheme);
      });
    });

    test.describe('focus behavior', () => {
      skipInBrowsers(['firefox', 'webkit']);

      test('should have correct focus cycle', async ({ page }) => {
        await initCarousel(page, {
          controlsBackground: 'frosted',
          controlsLayout: 'edges',
          amountOfSlides: 2,
          withFocusableElements: true,
          heading: '',
        });
        const host = getHost(page);

        await page.keyboard.press('Tab');
        expect(await getActiveElementId(page)).toBe('link-before');

        // the controls precede the slides: the pagination, then both buttons
        await page.keyboard.press('Tab');
        await expect(getBullets(page).nth(0)).toBeFocused();

        await page.keyboard.press('Tab');
        await expect(getBullets(page).nth(1)).toBeFocused();

        await page.keyboard.press('Tab');
        await expect(getEdgePrev(page)).toBeFocused();

        await page.keyboard.press('Tab');
        await expect(getEdgeNext(page)).toBeFocused();

        await page.keyboard.press('Tab');
        expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide01');

        await page.keyboard.press('Tab');
        expect(await getActiveElementId(page)).toBe('link-1');

        await page.keyboard.press('Tab');
        expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide02');

        await page.keyboard.press('Tab');
        expect(await getActiveElementId(page)).toBe('link-2');

        await page.keyboard.press('Tab');
        expect(await getActiveElementId(page)).toBe('link-after');
      });

      test('should focus the active slide if next button is clicked and then tabbed', async ({ page }) => {
        await initCarousel(page, { controlsBackground: 'frosted', controlsLayout: 'edges' });
        const host = getHost(page);
        const [, slide2] = await getSlideElements(page);

        await getEdgeNext(page).focus();
        await page.keyboard.press('Enter');
        await waitForSlideToBeActive(slide2);
        await page.keyboard.press('Tab');

        expect(await getActiveElementIdInShadowRoot(host)).toBe('splide-slide02');
        await isElementCompletelyInViewport(slide2);
      });
    });
  });
});

test.describe('alignSlides', () => {
  const initAlignedCarousel = (page: Page, amountOfSlides: number, alignSlides?: 'start' | 'center') => {
    const slides = Array.from(Array(amountOfSlides), (_, i) => `<div>Slide ${i + 1}</div>`).join('');
    return setContentWithDesignSystem(
      page,
      `<p-carousel slides-per-page="3"${alignSlides ? ` align-slides="${alignSlides}"` : ''}>${slides}</p-carousel>`
    );
  };

  // the space before the first and after the last slide, measured from the edges of the carousel
  const getSpaceAroundSlides = async (page: Page): Promise<[number, number]> => {
    const slides = page.locator('p-carousel .splide__slide');
    const host = await getHost(page).boundingBox();
    const first = await slides.first().boundingBox();
    const last = await slides.last().boundingBox();
    assertDefined(host);
    assertDefined(first);
    assertDefined(last);

    return [first.x - host.x, host.x + host.width - (last.x + last.width)];
  };

  test('should align slides that do not fill the carousel at the start by default', async ({ page }) => {
    await initAlignedCarousel(page, 2);
    const [before, after] = await getSpaceAroundSlides(page);

    expect(after - before).toBeGreaterThan(100);
  });

  test('should center slides that do not fill the carousel', async ({ page }) => {
    await initAlignedCarousel(page, 2, 'center');
    const [before, after] = await getSpaceAroundSlides(page);

    expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
  });

  test('should keep slides that overflow at the start', async ({ page }) => {
    await initAlignedCarousel(page, 4);
    const [beforeStart] = await getSpaceAroundSlides(page);

    await setProperty(getHost(page), 'alignSlides', 'center');
    await waitForStencilLifecycle(page);
    const [beforeCenter] = await getSpaceAroundSlides(page);

    expect(beforeCenter).toBe(beforeStart);
  });
});
