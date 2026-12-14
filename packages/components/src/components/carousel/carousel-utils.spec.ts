import type { Splide } from '@splidejs/splide';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as carouselUtils from './carousel-utils';

describe('getSplideBreakpoints()', () => {
  it('should return correct result for flat BreakpointCustomizable parameter', () => {
    expect(carouselUtils.getSplideBreakpoints(10)).toEqual({ 0: { autoWidth: false, perPage: 10 } });
  });

  it('should return correct result for nested BreakpointCustomizable parameter', () => {
    expect(carouselUtils.getSplideBreakpoints({ base: 5, s: 10, m: 'auto' })).toEqual({
      0: { autoWidth: false, perPage: 5 },
      760: { autoWidth: false, perPage: 10 },
      1000: { autoWidth: true, perPage: 1 },
    });
  });

  it('should return correct result for nested floating number BreakpointCustomizable parameter', () => {
    expect(carouselUtils.getSplideBreakpoints({ base: 2.2, xs: 2.5, s: 2.9 })).toEqual({
      0: { autoWidth: false, perPage: 2 },
      480: { autoWidth: false, perPage: 3 },
      760: { autoWidth: false, perPage: 3 },
    });
  });
});

describe('getSlidesAndAddAttributes()', () => {
  const getChildren = (): HTMLElement[] => {
    const child1 = document.createElement('div');
    child1.id = 'child1';

    const child2 = document.createElement('span');
    child2.id = 'child2';

    const child3 = document.createElement('p');
    child3.id = 'child3';

    return [child1, child2, child3];
  };

  it('should return parameters children as array ', () => {
    const host = document.createElement('p-carousel');
    expect(carouselUtils.getSlidesAndAddAttributes(host)).toEqual([]);

    const children = getChildren();
    host.append(...children);
    expect(carouselUtils.getSlidesAndAddAttributes(host)).toEqual(children);
  });

  it('should not return parameters children with slot="heading" or slot="post-heading"', () => {
    const host = document.createElement('p-carousel');

    const [child1, child2, child3] = getChildren();
    child2.slot = 'heading';
    child3.slot = 'description';

    host.append(child1, child2, child3);
    expect(carouselUtils.getSlidesAndAddAttributes(host)).toEqual([child1]);
  });

  it('should add incremental slot="slide-x" and tabindex="0" properties and attributes on each child', () => {
    const host = document.createElement('p-carousel');
    const children = getChildren();
    host.append(...children);

    const result = carouselUtils.getSlidesAndAddAttributes(host);
    result.forEach((child, i) => {
      expect(child.slot).toBe(`slide-${i}`);
      expect(child.getAttribute('slot')).toBe(`slide-${i}`);
    });
  });
});

describe('getSlideStatusMessage()', () => {
  it('should format default slideLabel with 1-based index and total', () => {
    expect(carouselUtils.getSlideStatusMessage(carouselUtils.DEFAULT_SLIDE_LABEL, 0, 5)).toBe('1 of 5');
    expect(carouselUtils.getSlideStatusMessage(carouselUtils.DEFAULT_SLIDE_LABEL, 2, 5)).toBe('3 of 5');
  });

  it('should format custom intl slideLabel', () => {
    expect(carouselUtils.getSlideStatusMessage('Slide %s von %s', 1, 6)).toBe('Slide 2 von 6');
  });
});

describe('getAmountOfPages()', () => {
  it.each<[number, number, number]>([
    [0, 1, 0],
    [0, 2, 0],
    [0, 3, 0],
    [1, 1, 1],
    [2, 1, 2],
    [3, 1, 3],
    [2, 2, 1],
    [3, 2, 2],
    [4, 2, 3],
    [5, 2, 4],
    [6, 2, 5],
    [7, 2, 6],
    [3, 3, 1],
    [4, 3, 2],
    [5, 3, 3],
    [6, 3, 4],
    [7, 3, 5],
    [1, 4, 1],
    [2, 4, 1],
    [3, 4, 1],
    [4, 4, 1],
    [5, 4, 2],
    [6, 4, 3],
  ])('should for amountOfSlides: %s and slidesPerPage: %s return: %s', (amountOfSlides, slidesPerPage, result) => {
    expect(carouselUtils.getAmountOfPages(amountOfSlides, slidesPerPage)).toBe(result);
  });
});

describe('isFirstPage()', () => {
  it('should return true if splide.index === 0', () => {
    expect(carouselUtils.isFirstPage({ index: 0 } as Splide)).toBe(true);
  });

  it('should return false for splide.index !== 0', () => {
    expect(carouselUtils.isFirstPage({ index: 1 } as Splide)).toBe(false);
    expect(carouselUtils.isFirstPage({ index: 2 } as Splide)).toBe(false);
    expect(carouselUtils.isFirstPage({ index: 5 } as Splide)).toBe(false);
  });
});

describe('isLastPage()', () => {
  it('should return true for splide.index >= amountOfPages - 1', () => {
    expect(carouselUtils.isLastPage({ index: 0 } as Splide, 1)).toBe(true);
    expect(carouselUtils.isLastPage({ index: 1 } as Splide, 1)).toBe(true);
    expect(carouselUtils.isLastPage({ index: 1 } as Splide, 2)).toBe(true);

    expect(carouselUtils.isLastPage({ index: 4 } as Splide, 5)).toBe(true);
    expect(carouselUtils.isLastPage({ index: 5 } as Splide, 5)).toBe(true);
    expect(carouselUtils.isLastPage({ index: 6 } as Splide, 5)).toBe(true);
  });

  it('should return false for splide.index < amountOfPages - 1', () => {
    expect(carouselUtils.isLastPage({ index: 0 } as Splide, 2)).toBe(false);

    expect(carouselUtils.isLastPage({ index: 0 } as Splide, 5)).toBe(false);
    expect(carouselUtils.isLastPage({ index: 1 } as Splide, 5)).toBe(false);
    expect(carouselUtils.isLastPage({ index: 2 } as Splide, 5)).toBe(false);
    expect(carouselUtils.isLastPage({ index: 3 } as Splide, 5)).toBe(false);
  });
});

describe('slidePrev()', () => {
  it.each<[number, number, string | number]>([
    [5, 5, 3],
    [4, 5, '<'],
    [3, 5, '<'],
    [2, 5, '<'],
    [1, 5, '<'],
    [0, 5, 4],
    [1, 2, '<'],
    [0, 2, 1],
  ])(
    'should for splide.index: %s and amountOfPages: %s call splide.go() with: %s',
    (index, amountOfPages, expected) => {
      const go: (page: string | number) => Splide = vi.fn();
      const splide = { index, go } as Splide;

      carouselUtils.slidePrev(splide, amountOfPages);
      expect(go).toHaveBeenCalledWith(expected);
    }
  );
});

describe('slideNext()', () => {
  it.each<[number, number, string | number]>([
    [0, 5, '>'],
    [1, 5, '>'],
    [2, 5, '>'],
    [3, 5, '>'],
    [4, 5, 0],
    [5, 5, 0],
  ])(
    'should for splide.index: %s and amountOfPages: %s call splide.go() with: %s',
    (index, amountOfPages, expected) => {
      const go: (page: string | number) => Splide = vi.fn();
      const splide = { index, go } as Splide;

      carouselUtils.slideNext(splide, amountOfPages);
      expect(go).toHaveBeenCalledWith(expected);
    }
  );
});

const getSplide = (index = 1, length = 3, options?: Splide['options']): Splide =>
  ({
    index,
    length,
    options: {
      i18n: {
        next: 'custom next',
        prev: 'custom prev',
        last: 'custom last',
        first: 'custom first',
      } as Splide['options']['i18n'],
      perPage: 1,
      ...options,
    },
  }) as Splide;

describe('updatePrevNextButtons()', () => {
  const getButtons = (): [HTMLPButtonPureElement, HTMLPButtonPureElement] => {
    const btnPrev = document.createElement('p-button-pure') as HTMLPButtonPureElement;
    btnPrev.id = 'btnPrev';
    const btnNext = document.createElement('p-button-pure') as HTMLPButtonPureElement;
    btnNext.id = 'btnNext';

    return [btnPrev, btnNext];
  };

  // splide.options.perPage is 1, so getAmountOfPages(length, 1) === length
  it.each<[number, number, string, string]>([
    [1, 3, 'custom prev', 'custom next'], // neither first nor last page
    [0, 3, 'custom last', 'custom next'], // first page
    [2, 3, 'custom prev', 'custom first'], // last page
    [0, 1, 'custom last', 'custom first'], // first and last page at once
  ])(
    'should for splide.index: %s and splide.length: %s set aria-label of btnPrev: %s and btnNext: %s',
    (index, length, prevLabel, nextLabel) => {
      const [btnPrev, btnNext] = getButtons();

      carouselUtils.updatePrevNextButtons(btnPrev, btnNext, getSplide(index, length));

      expect(btnPrev.aria).toEqual({ 'aria-label': prevLabel });
      expect(btnNext.aria).toEqual({ 'aria-label': nextLabel });
    }
  );

  it.each<[number, number, boolean, boolean]>([
    [1, 3, false, false],
    [0, 3, true, false],
    [2, 3, false, true],
    [0, 1, true, true],
  ])(
    'should for splide.index: %s and splide.length: %s set disabled of btnPrev: %s and btnNext: %s',
    (index, length, prevDisabled, nextDisabled) => {
      const [btnPrev, btnNext] = getButtons();

      carouselUtils.updatePrevNextButtons(btnPrev, btnNext, getSplide(index, length));

      expect(btnPrev.disabled).toBe(prevDisabled);
      expect(btnNext.disabled).toBe(nextDisabled);
    }
  );

  // 6 slides with 3 per page are 4 pages, which the last one of starts at index 3
  it.each<[number, Splide['options']['focus'], boolean, string]>([
    [2, undefined, false, 'custom next'],
    [3, undefined, true, 'custom first'],
    [3, 'center', false, 'custom next'], // every slide is a position of its own
    [4, 'center', false, 'custom next'],
    [5, 'center', true, 'custom first'],
  ])(
    'should for splide.index: %s of 6 slides with 3 per page and focus: %s set disabled of btnNext: %s and its aria-label: %s',
    (index, focus, nextDisabled, nextLabel) => {
      const [btnPrev, btnNext] = getButtons();

      carouselUtils.updatePrevNextButtons(btnPrev, btnNext, getSplide(index, 6, { perPage: 3, focus }));

      expect(btnNext.disabled).toBe(nextDisabled);
      expect(btnNext.aria).toEqual({ 'aria-label': nextLabel });
    }
  );
});

const bulletMarkup = '<span class="bullet"></span>';
const bulletActiveMarkup = '<span class="bullet bullet--active"></span>';
const bulletInfiniteMarkup = '<span class="bullet bullet--infinite"></span>';

describe('renderPagination()', () => {
  const splide = getSplide();
  it('should render correct children of pagination', () => {
    const el = document.createElement('div');

    carouselUtils.renderPagination(el, 1, -1, splide);
    expect(el.innerHTML).toBe(bulletMarkup);

    carouselUtils.renderPagination(el, 2, -1, splide);
    expect(el.innerHTML).toBe([bulletMarkup, bulletMarkup].join(''));

    carouselUtils.renderPagination(el, 3, -1, splide);
    expect(el.innerHTML).toBe([bulletMarkup, bulletMarkup, bulletMarkup].join(''));
  });

  it('should render correct children of pagination with activeIndex', () => {
    const el = document.createElement('div');

    carouselUtils.renderPagination(el, 1, 0, splide);
    expect(el.innerHTML).toBe(bulletActiveMarkup);

    carouselUtils.renderPagination(el, 2, 1, splide);
    expect(el.innerHTML).toBe([bulletMarkup, bulletActiveMarkup].join(''));

    carouselUtils.renderPagination(el, 3, 1, splide);
    expect(el.innerHTML).toBe([bulletMarkup, bulletActiveMarkup, bulletMarkup].join(''));
  });

  it('should render correct children of pagination when using less or equal than 5 slides', () => {
    const el = document.createElement('div');

    carouselUtils.renderPagination(el, 4, 0, splide);
    expect(el.innerHTML).toBe([bulletActiveMarkup, bulletMarkup, bulletMarkup, bulletMarkup].join(''));

    carouselUtils.renderPagination(el, 5, 0, splide);
    expect(el.innerHTML).toBe([bulletActiveMarkup, bulletMarkup, bulletMarkup, bulletMarkup, bulletMarkup].join(''));
  });

  it('should render correct children of pagination when using more than 5 slides', () => {
    const el = document.createElement('div');

    carouselUtils.renderPagination(el, 6, 0, splide);
    expect(el.innerHTML).toBe(
      [bulletActiveMarkup, bulletMarkup, bulletMarkup, bulletMarkup, bulletInfiniteMarkup, bulletMarkup].join('')
    );

    carouselUtils.renderPagination(el, 6, 1, splide);
    expect(el.innerHTML).toBe(
      [bulletMarkup, bulletActiveMarkup, bulletMarkup, bulletMarkup, bulletInfiniteMarkup, bulletMarkup].join('')
    );

    carouselUtils.renderPagination(el, 6, 2, splide);
    expect(el.innerHTML).toBe(
      [bulletInfiniteMarkup, bulletMarkup, bulletActiveMarkup, bulletMarkup, bulletInfiniteMarkup, bulletMarkup].join(
        ''
      )
    );

    carouselUtils.renderPagination(el, 6, 3, splide);
    expect(el.innerHTML).toBe(
      [bulletMarkup, bulletInfiniteMarkup, bulletMarkup, bulletActiveMarkup, bulletMarkup, bulletInfiniteMarkup].join(
        ''
      )
    );

    carouselUtils.renderPagination(el, 6, 4, splide);
    expect(el.innerHTML).toBe(
      [bulletMarkup, bulletInfiniteMarkup, bulletMarkup, bulletMarkup, bulletActiveMarkup, bulletMarkup].join('')
    );

    carouselUtils.renderPagination(el, 6, 5, splide);
    expect(el.innerHTML).toBe(
      [bulletMarkup, bulletInfiniteMarkup, bulletMarkup, bulletMarkup, bulletMarkup, bulletActiveMarkup].join('')
    );
  });
});

describe('updatePagination()', () => {
  it('should remove bullet--active class from child', () => {
    const el = document.createElement('div');
    el.innerHTML = [bulletMarkup, bulletMarkup, bulletActiveMarkup].join('');

    expect(el.children[2].outerHTML).toBe(bulletActiveMarkup);
    expect(el.children[2].classList).toContain('bullet--active');

    carouselUtils.updatePagination(el, 3, 0);
    expect(el.children[2].outerHTML).toBe(bulletMarkup);
    expect(el.children[2].outerHTML).not.toContain('bullet--active');
  });

  it('should add bullet--active class to child on newIndex', () => {
    const el = document.createElement('div');
    el.innerHTML = [bulletMarkup, bulletActiveMarkup, bulletMarkup].join('');

    expect(el.children[2].outerHTML).toBe(bulletMarkup);
    expect(el.children[2].classList).not.toContain('bullet--active');

    carouselUtils.updatePagination(el, 3, 2);
    expect(el.children[2].outerHTML).toBe(bulletActiveMarkup);
    expect(el.children[2].classList).toContain('bullet--active');
  });

  it('should update bullet classes when using more than 5 slides at start', () => {
    const el = document.createElement('div');
    el.innerHTML = [
      bulletMarkup,
      bulletActiveMarkup,
      bulletMarkup,
      bulletMarkup,
      bulletInfiniteMarkup,
      bulletMarkup,
    ].join('');

    expect(el.children[0].outerHTML).toBe(bulletMarkup);
    expect(el.children[1].outerHTML).toBe(bulletActiveMarkup);
    expect(el.children[2].outerHTML).toBe(bulletMarkup);

    carouselUtils.updatePagination(el, 6, 2);
    expect(el.children[0].outerHTML).toBe(bulletInfiniteMarkup);
    expect(el.children[1].outerHTML).toBe(bulletMarkup);
    expect(el.children[2].outerHTML).toBe(bulletActiveMarkup);
  });

  it('should update bullet classes when using more than 5 slides at the middle', () => {
    const el = document.createElement('div');
    el.innerHTML = [
      bulletMarkup,
      bulletInfiniteMarkup,
      bulletMarkup,
      bulletActiveMarkup,
      bulletMarkup,
      bulletInfiniteMarkup,
      bulletMarkup,
    ].join('');

    expect(el.children[1].outerHTML).toBe(bulletInfiniteMarkup);
    expect(el.children[2].outerHTML).toBe(bulletMarkup);
    expect(el.children[3].outerHTML).toBe(bulletActiveMarkup);
    expect(el.children[4].outerHTML).toBe(bulletMarkup);
    expect(el.children[5].outerHTML).toBe(bulletInfiniteMarkup);

    carouselUtils.updatePagination(el, 7, 4);
    expect(el.children[2].outerHTML).toBe(bulletInfiniteMarkup);
    expect(el.children[3].outerHTML).toBe(bulletMarkup);
    expect(el.children[4].outerHTML).toBe(bulletActiveMarkup);
    expect(el.children[5].outerHTML).toBe(bulletMarkup);
    expect(el.children[6].outerHTML).toBe(bulletInfiniteMarkup);
  });

  it('should update bullet classes when using more than 5 slides at end', () => {
    const el = document.createElement('div');
    el.innerHTML = [
      bulletMarkup,
      bulletInfiniteMarkup,
      bulletMarkup,
      bulletMarkup,
      bulletActiveMarkup,
      bulletMarkup,
    ].join('');

    expect(el.children[5].outerHTML).toBe(bulletMarkup);
    expect(el.children[4].outerHTML).toBe(bulletActiveMarkup);
    expect(el.children[3].outerHTML).toBe(bulletMarkup);

    carouselUtils.updatePagination(el, 6, 3);
    expect(el.children[5].outerHTML).toBe(bulletInfiniteMarkup);
    expect(el.children[4].outerHTML).toBe(bulletMarkup);
    expect(el.children[3].outerHTML).toBe(bulletActiveMarkup);
  });
});

describe('getBulletLabel()', () => {
  const splide = { options: { i18n: { slideX: 'Go to slide %s', pageX: 'Go to page %s' } } } as unknown as Splide;

  it('should return i18n.pageX', () => {
    expect(carouselUtils.getBulletLabel(splide, false)).toBe('Go to page %s');
  });

  it('should return i18n.slideX when focusOnCenterSlide is true', () => {
    expect(carouselUtils.getBulletLabel(splide, true)).toBe('Go to slide %s');
  });
});

// one letter per bullet: (a)ctive, (d)efault, (i)nfinite and (h)idden
const getBulletStates = (el: HTMLElement): string =>
  Array.from(el.children, ({ classList }) =>
    classList.contains('bullet--active')
      ? 'a'
      : classList.contains('bullet--hidden')
        ? 'h'
        : classList.contains('bullet--infinite')
          ? 'i'
          : 'd'
  ).join('');

describe('renderBullets()', () => {
  it('should not throw when paginationEl is undefined', () => {
    expect(() => carouselUtils.renderBullets(undefined, 3, 0, 'Go to page %s')).not.toThrow();
  });

  it('should render one labelled button per page', () => {
    const el = document.createElement('div');

    carouselUtils.renderBullets(el, 3, 1, 'Go to page %s');
    expect(el.innerHTML).toBe(
      [
        '<button type="button" class="bullet" aria-label="Go to page 1"></button>',
        '<button type="button" class="bullet bullet--active" aria-label="Go to page 2" aria-current="true"></button>',
        '<button type="button" class="bullet" aria-label="Go to page 3"></button>',
      ].join('')
    );
  });

  it('should keep existing buttons when the amount of pages changes', () => {
    const el = document.createElement('div');
    carouselUtils.renderBullets(el, 3, 0, 'Go to page %s');
    const [bullet1, bullet2, bullet3] = Array.from(el.children);

    carouselUtils.renderBullets(el, 4, 0, 'Go to page %s');
    expect(Array.from(el.children).slice(0, 3)).toEqual([bullet1, bullet2, bullet3]);
    expect(el.children.length).toBe(4);
    expect(el.children[3].getAttribute('aria-label')).toBe('Go to page 4');

    carouselUtils.renderBullets(el, 2, 0, 'Go to page %s');
    expect(Array.from(el.children)).toEqual([bullet1, bullet2]);
  });

  it('should update the label of existing buttons', () => {
    const el = document.createElement('div');
    carouselUtils.renderBullets(el, 2, 0, 'Go to page %s');

    carouselUtils.renderBullets(el, 2, 0, 'Gehe zu Seite %s');
    expect(Array.from(el.children, (bullet) => bullet.getAttribute('aria-label'))).toEqual([
      'Gehe zu Seite 1',
      'Gehe zu Seite 2',
    ]);
  });

  it('should mark the last bullet as active when activeIndex exceeds the amount of pages', () => {
    const el = document.createElement('div');

    carouselUtils.renderBullets(el, 3, 5, 'Go to page %s');
    expect(getBulletStates(el)).toBe('dda');
  });
});

describe('updateBullets()', () => {
  const getPaginationEl = (amountOfPages: number): HTMLElement => {
    const el = document.createElement('div');
    carouselUtils.renderBullets(el, amountOfPages, 0, 'Go to page %s');
    return el;
  };

  it('should not throw when paginationEl is undefined', () => {
    expect(() => carouselUtils.updateBullets(undefined, 3, 0)).not.toThrow();
  });

  it('should set aria-current on the active bullet only', () => {
    const el = getPaginationEl(3);

    carouselUtils.updateBullets(el, 3, 2);
    expect(Array.from(el.children, (bullet) => bullet.getAttribute('aria-current'))).toEqual([null, null, 'true']);
  });

  it.each<[number, number, string]>([
    [5, 0, 'adddd'],
    [5, 4, 'dddda'],
    [6, 0, 'adddih'],
    [6, 1, 'daddih'],
    [6, 2, 'ddadih'],
    [6, 3, 'hidadd'],
    [6, 4, 'hiddad'],
    [6, 5, 'hiddda'],
    [10, 0, 'adddihhhhh'],
    [10, 4, 'hhidadihhh'],
    [10, 7, 'hhhhhidadd'],
    [10, 9, 'hhhhhiddda'],
  ])('should for amountOfPages: %s and newIndex: %s set bullet states %s', (amountOfPages, newIndex, expected) => {
    const el = getPaginationEl(amountOfPages);

    carouselUtils.updateBullets(el, amountOfPages, newIndex);
    expect(getBulletStates(el)).toBe(expected);
  });
});

describe('getColorSchemeBelowControls()', () => {
  const getElement = (left: number, right: number, colorScheme?: string): HTMLElement => {
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ left, right }) as DOMRect;
    if (colorScheme) {
      el.style.colorScheme = colorScheme;
    }
    return el;
  };
  // 3 slides of 100px with a gap of 20px, of which each slotted element has its own color scheme
  const getSlides = (colorSchemes: string[]): [HTMLElement[], HTMLElement[]] => {
    const slides = colorSchemes.map((colorScheme) => getElement(0, 0, colorScheme));
    // getComputedStyle() only resolves the color scheme of connected elements, like in a browser
    document.body.append(...slides);
    return [colorSchemes.map((_, i) => getElement(i * 120, i * 120 + 100)), slides];
  };

  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each<[[number, number], string[], string | undefined]>([
    [[130, 210], ['light', 'dark', 'light'], 'dark'], // within the 2nd slide
    [[90, 230], ['light', 'dark', 'light'], undefined], // covers all slides
    [[90, 230], ['dark', 'dark', 'dark'], 'dark'],
    [[90, 210], ['only dark', 'only dark', 'light'], 'dark only'], // covers 1st and 2nd slide, serialized like a browser
    [[90, 210], ['dark', 'only dark', 'light'], undefined],
    [[100, 120], ['dark', 'dark', 'dark'], undefined], // within the gap, touching both slides
    [[400, 500], ['dark', 'dark', 'dark'], undefined], // next to the slides
  ])('should for controls from/to: %j and color schemes: %j return %s', ([left, right], colorSchemes, expected) => {
    const [splideSlides, slides] = getSlides(colorSchemes);

    expect(carouselUtils.getColorSchemeBelowControls(getElement(left, right), splideSlides, slides)).toBe(expected);
  });

  it('should ignore a slide Splide has no element for yet', () => {
    const [splideSlides, slides] = getSlides(['dark', 'light']);

    expect(carouselUtils.getColorSchemeBelowControls(getElement(0, 400), splideSlides.slice(0, 1), slides)).toBe(
      'dark'
    );
  });
});

describe('getLangDirection()', () => {
  it('should return correct fallback language direction of "ltr"', () => {
    const wrapper = document.createElement('div');
    const host = document.createElement('p-carousel');
    wrapper.append(host);
    expect(carouselUtils.getLangDirection(host)).toBe('ltr');
  });

  it('should return correct language direction if wrapper has dir="rtl"', () => {
    const wrapper = document.createElement('div');
    const host = document.createElement('p-carousel');
    wrapper.append(host);
    wrapper.setAttribute('dir', 'rtl');
    expect(carouselUtils.getLangDirection(host)).toBe('rtl');
  });
});

describe('isInfinitePagination()', () => {
  it.each<[number, boolean]>([
    [0, false],
    [5, false],
    [6, true],
    [100, true],
  ])('should return %s for amountOfPages=%s (threshold is 5)', (amountOfPages, expected) => {
    expect(carouselUtils.isInfinitePagination(amountOfPages)).toBe(expected);
  });
});

describe('updateBulletState()', () => {
  const buildPagination = (amount: number): HTMLElement => {
    const el = document.createElement('div');
    el.innerHTML = Array.from(new Array(amount), () => '<span class="bullet"></span>').join('');
    return el;
  };

  // INFINITE_BULLET_OFFSET = 2, INFINITE_BULLET_AMOUNT = 5; columnGap is read via getComputedStyle, which jsdom
  // leaves empty, so stub it to assert the actual translateX math.
  const mockColumnGap = (gap: string): void => {
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ columnGap: gap } as CSSStyleDeclaration);
  };

  it('should apply the start-case pagination class and reset transform at the start of the range', () => {
    const el = buildPagination(8);
    carouselUtils.updateBulletState(el, 8, 0);
    expect(el.classList.contains('pagination--infinite')).toBe(true);
    expect(el.style.transform).toBe('translateX(0px)');
  });

  it('should offset the transform by (index - offset) column-gaps in the middle of the range', () => {
    mockColumnGap('8px');
    const el = buildPagination(8);
    carouselUtils.updateBulletState(el, 8, 4);
    expect(el.classList.contains('pagination--infinite')).toBe(false);
    expect(el.style.transform).toBe('translateX(calc(-16px))');
  });

  it('should clamp the transform to the last window in the end-case of the range', () => {
    mockColumnGap('8px');
    const el = buildPagination(8);
    carouselUtils.updateBulletState(el, 8, 7);
    expect(el.classList.contains('pagination--infinite')).toBe(false);
    expect(el.style.transform).toBe('translateX(calc(-24px))');
  });

  it('should mark an infinite bullet around the active index', () => {
    const el = buildPagination(8);
    carouselUtils.updateBulletState(el, 8, 0);
    const infiniteBullets = el.querySelectorAll('.bullet--infinite');
    expect(infiniteBullets.length).toBeGreaterThan(0);
  });

  it('should mark the left infinite bullet in the end-case of the range', () => {
    const el = buildPagination(8);
    carouselUtils.updateBulletState(el, 8, 7);
    // end-case marks the bullet at amountOfPages - INFINITE_BULLET_AMOUNT = 3
    expect(el.children[3].classList.contains('bullet--infinite')).toBe(true);
  });
});
