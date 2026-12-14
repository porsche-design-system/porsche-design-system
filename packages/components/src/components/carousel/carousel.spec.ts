import * as splideModule from '@splidejs/splide';
import { Splide } from '@splidejs/splide';
import { forceUpdate } from '@stencil/core';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as breakpointCustomizableUtils from '../../utils/breakpoint-customizable';
import * as breakpointObserverUtils from '../../utils/breakpoint-observer';
import * as breakpointObserverUtilsUtils from '../../utils/breakpoint-observer-utils';
import * as childrenObserverUtils from '../../utils/children-observer';
import * as hasDescription from '../../utils/form/hasDescription';
import * as hasHeading from '../../utils/form/hasHeading';
import * as jsonUtils from '../../utils/json';
import * as validatePropsUtils from '../../utils/validation/validateProps';
import { Carousel } from './carousel';
import * as carouselUtils from './carousel-utils';

const splideMock = {
  index: 0,
  on: (_: any, __: any) => ({}) as Splide,
  mount: () => {},
  Components: { Elements: { slides: [] } },
} as Splide;

const getContainerEl = (): HTMLElement => {
  const container = document.createElement('div');
  container.className = 'splide';

  const track = document.createElement('div');
  track.className = 'splide__track';

  const list = document.createElement('div');
  list.className = 'splide__list';

  track.append(list);
  container.append(track);

  return container;
};

const getHostEl = (): HTMLElement => {
  const host = document.createElement('p-carousel');
  host.attachShadow({ mode: 'open' });
  return host;
};

let originalMatchMedia: typeof window.matchMedia;
beforeAll(() => {
  originalMatchMedia = window.matchMedia;
  // global window matchMedia mock does not work here
  // @ts-expect-error
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  });
});

afterAll(() => {
  window.matchMedia = originalMatchMedia;
});

describe('connectedCallback', () => {
  it('should call this.observeBreakpointChange()', () => {
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    const spy = vi.spyOn(component, 'observeBreakpointChange' as any);

    component.connectedCallback();
    expect(spy).toHaveBeenCalledWith();
  });

  it('should call this.updateSlidesAndPagination() and forceUpdate() when observed children change', () => {
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    const updateSpy = vi.spyOn(component, 'updateSlidesAndPagination' as any).mockImplementation(() => {});
    const observeChildrenSpy = vi.spyOn(childrenObserverUtils, 'observeChildren');

    component.connectedCallback();

    // invoke the callback passed to observeChildren to simulate a slotted child change
    observeChildrenSpy.mock.calls[0][1]();

    expect(updateSpy).toHaveBeenCalledWith();
    expect(forceUpdate).toHaveBeenCalledWith(component.host);
  });

  describe('on reconnect', () => {
    it('should call this.updateSlidesAndPagination()', () => {
      const component = new Carousel();
      component.host = document.createElement('p-carousel');
      component['splide'] = splideMock;
      const spy = vi.spyOn(component, 'updateSlidesAndPagination' as any).mockImplementation(() => {});

      component.connectedCallback();
      expect(spy).toHaveBeenCalledWith();
    });

    it('should call this.registerSplideHandlers() with correct parameters', () => {
      const component = new Carousel();
      component.host = document.createElement('p-carousel');
      component['splide'] = splideMock;
      vi.spyOn(component, 'updateSlidesAndPagination' as any).mockImplementation(() => {});
      const spy = vi.spyOn(component, 'registerSplideHandlers' as any);

      component.connectedCallback();
      expect(spy).toHaveBeenCalledWith(component['splide']);
    });
  });
});

describe('componentWillLoad', () => {
  it('should call parseJSON() in private "parsedSlidesPerPage()" with correct parameters', () => {
    const spy = vi.spyOn(breakpointCustomizableUtils, 'parseJSON').mockReturnValue(5);
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    component.slidesPerPage = 2;

    component.componentWillLoad();
    expect(spy).toHaveBeenCalledWith(2);

    expect(component.slidesPerPage).toBe(2);
    expect((component as any).parsedSlidesPerPage).toBe(5);
  });

  it('should call this.updateSlidesAndPagination()', () => {
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    const spy = vi.spyOn(component, 'updateSlidesAndPagination' as any);

    component.componentWillLoad();
    expect(spy).toHaveBeenCalledWith();
  });

  it('should call this.observeBreakpointChange()', () => {
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    const spy = vi.spyOn(component, 'observeBreakpointChange' as any);

    component.componentWillLoad();
    expect(spy).toHaveBeenCalledWith();
  });
});

describe('componentDidLoad', () => {
  it('should call getSplideBreakpoints() with correct parameters', () => {
    // biome-ignore lint/complexity/useArrowFunction: vitest requires normal function
    vi.spyOn(splideModule, 'Splide').mockImplementation(function () {
      return splideMock;
    });
    const spy = vi.spyOn(carouselUtils, 'getSplideBreakpoints');
    const component = new Carousel();
    component.host = getHostEl();
    component['container'] = getContainerEl(); // ref to actual container element
    component.slidesPerPage = 3;

    component.componentDidLoad();
    expect(spy).toHaveBeenCalledWith(3);
  });

  it('should call parseJSONAttribute() with correct parameter', () => {
    // biome-ignore lint/complexity/useArrowFunction: vitest requires normal function
    vi.spyOn(splideModule, 'Splide').mockImplementation(function () {
      return splideMock;
    });
    const spy = vi.spyOn(jsonUtils, 'parseJSONAttribute');
    const component = new Carousel();
    component.host = getHostEl();
    component['container'] = getContainerEl(); // ref to actual container element
    component.intl = { first: 'first' };

    component.componentDidLoad();
    expect(spy).toHaveBeenCalledWith(component.intl);
  });

  it('should call Splide constructor with correct parameters and set this.splide', () => {
    // biome-ignore lint/complexity/useArrowFunction: vitest requires normal function
    const spy = vi.spyOn(splideModule, 'Splide').mockImplementation(function () {
      return splideMock;
    });

    const component = new Carousel();
    component.host = getHostEl();
    component['container'] = getContainerEl(); // ref to actual container element
    expect(component['splide']).toBeUndefined();

    component.componentDidLoad();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]).toMatchSnapshot();
    expect(component['splide']).toBe(splideMock);
  });

  it('should call Splide constructor with correct parameters and set this.splide for slidesPerPage=auto', () => {
    // biome-ignore lint/complexity/useArrowFunction: vitest requires normal function
    const spy = vi.spyOn(splideModule, 'Splide').mockImplementation(function () {
      return splideMock;
    });

    const component = new Carousel();
    component.host = getHostEl();
    component['container'] = getContainerEl(); // ref to actual container element
    component.slidesPerPage = 'auto';
    expect(component['splide']).toBeUndefined();

    component.componentDidLoad();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]).toMatchSnapshot();
    expect(component['splide']).toBe(splideMock);
  });

  it('should call this.registerSplideHandlers() with correct parameters', () => {
    // biome-ignore lint/complexity/useArrowFunction: vitest requires normal function
    vi.spyOn(splideModule, 'Splide').mockImplementation(function () {
      return splideMock;
    });
    const component = new Carousel();
    component.host = getHostEl();
    component['container'] = getContainerEl(); // ref to actual container element
    const spy = vi.spyOn(component, 'registerSplideHandlers' as any);

    component.componentDidLoad();
    expect(spy).toHaveBeenCalledWith(splideMock);
  });
});

describe('render', () => {
  it('should call hasHeading() with correct parameters', () => {
    const spy = vi.spyOn(hasHeading, 'hasHeading');
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    component.host.attachShadow({ mode: 'open' });
    component.heading = 'heading';

    component.render();
    expect(spy).toHaveBeenCalledWith(component.host, component.heading);
  });

  it('should call hasDescription() with correct parameters', () => {
    const spy = vi.spyOn(hasDescription, 'hasDescription');
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    component.host.attachShadow({ mode: 'open' });
    component.description = 'description';

    component.render();
    expect(spy).toHaveBeenCalledWith(component.host, component.description);
  });

  it('should call parseJSONBoolean() with correct parameter and set this.parsedPagination', () => {
    vi.spyOn(validatePropsUtils, 'validateProps').mockImplementation(() => {});
    const spy = vi.spyOn(breakpointCustomizableUtils, 'parseJSONBoolean').mockReturnValue(false);
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    component.host.attachShadow({ mode: 'open' });
    component.pagination = true;

    component.render();
    expect(spy).toHaveBeenCalledWith(true);

    expect((component as any).parsedPagination).toBe(false);
  });
});

describe('componentDidUpdate', () => {
  it('should call this.splide.refresh()', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const refreshSpy: () => Splide = vi.fn();
    const component = new Carousel();
    component['splide'] = { refresh: refreshSpy } as Splide;

    component.componentDidUpdate();
    expect(refreshSpy).toHaveBeenCalledWith();
  });

  it('should set drag in this.splide.options to true when amountOfPages > 1', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const component = new Carousel();

    const mockSplideInstance = {
      options: {},
      refresh: () => {},
    } as Splide;

    component['splide'] = mockSplideInstance;
    component['amountOfPages'] = 2;

    component.componentDidUpdate();
    expect(mockSplideInstance.options.drag).toBe(true);
  });

  it('should set drag in this.splide.options to false when amountOfPages <= 1', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const component = new Carousel();

    component['splide'] = {
      options: {},
      refresh: () => {},
    } as Splide;
    component['amountOfPages'] = 1;

    component.componentDidUpdate();
    expect(component['splide'].options.drag).toBe(false);
  });

  it('should set drag in this.splide.options to true when slidesPerPage set to auto', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const component = new Carousel();

    const mockSplideInstance = {
      options: {},
      refresh: () => {},
    } as Splide;

    component['splide'] = mockSplideInstance;
    component['slidesPerPage'] = 'auto';

    component.componentDidUpdate();
    expect(mockSplideInstance.options.drag).toBe(true);
  });

  it('should call renderPagination when hasNavigation = true', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockReturnValueOnce();
    const renderPaginationSpy = vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const component = new Carousel();
    component['splide'] = {
      options: {},
      refresh: () => {},
    } as Splide;
    Object.defineProperty(component, 'hasNavigation', { value: true });

    component.componentDidUpdate();
    expect(renderPaginationSpy).toHaveBeenCalledWith(
      component['paginationEl'],
      component['amountOfPages'],
      0,
      component['splide']
    );
  });

  it('should not call renderPagination when hasNavigation = false', () => {
    const renderPaginationSpy = vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const component = new Carousel();
    component['splide'] = {
      options: {},
      refresh: () => {},
    } as Splide;
    Object.defineProperty(component, 'hasNavigation', { value: false });

    component.componentDidUpdate();
    expect(renderPaginationSpy).not.toHaveBeenCalled();
  });

  it('should call updatePrevNextButtons() with correct parameters when hasNavigation = true', () => {
    const spy = vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const component = new Carousel();
    Object.defineProperty(component, 'hasNavigation', { value: true });
    component['splide'] = {
      refresh: () => {},
    } as Splide;

    component.componentDidUpdate();
    expect(spy).toHaveBeenCalledWith(component['btnPrev'], component['btnNext'], component['splide']);
  });

  it('should not call updatePrevNextButtons() when hasNavigation = false', () => {
    const spy = vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const component = new Carousel();
    Object.defineProperty(component, 'hasNavigation', { value: false });
    component['splide'] = {
      refresh: () => {},
    } as Splide;

    component.componentDidUpdate();
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('disconnectedCallback', () => {
  it('should call unobserveBreakpointChange() with correct parameters', () => {
    const spy = vi.spyOn(breakpointObserverUtils, 'unobserveBreakpointChange');
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    component['splide'] = { destroy: vi.fn() as any } as Splide;

    component.disconnectedCallback();
    expect(spy).toHaveBeenCalledWith(component.host);
  });

  it('should call this.splide.destroy()', () => {
    const destroySpy: () => Splide = vi.fn();
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    component['splide'] = { destroy: destroySpy } as Splide;

    component.disconnectedCallback();
    expect(destroySpy).toHaveBeenCalledWith();
  });
});

describe('registerSplideHandlers()', () => {
  it('should call this.splide.on() with correct parameters', () => {
    const onSpy: (_: any, __: any) => Splide = vi.fn();
    const component = new Carousel();
    const splide = { ...splideMock, on: onSpy } as Splide;

    component['registerSplideHandlers'](splide);
    expect(onSpy).toHaveBeenCalledTimes(4);
    expect(onSpy).toHaveBeenNthCalledWith(1, 'mounted', expect.any(Function));
    expect(onSpy).toHaveBeenNthCalledWith(2, 'move', expect.any(Function));
    expect(onSpy).toHaveBeenNthCalledWith(3, 'moved', expect.any(Function));
    expect(onSpy).toHaveBeenNthCalledWith(4, 'resized', component['syncControlsColorScheme']);
  });

  it('should call updatePrevNextButtons() and renderPagination() when this.splide.options.drag = true with correct parameters on mounted event', () => {
    const updatePrevNextButtonsSpy = vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const renderPaginationSpy = vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const component = new Carousel();
    component['splide'] = new Splide(getContainerEl(), { drag: true }); // actual implementation for verifying event emission
    component['registerSplideHandlers'](component['splide']);

    component['splide'].emit('mounted');
    expect(updatePrevNextButtonsSpy).toHaveBeenCalledWith(
      component['btnPrev'],
      component['btnNext'],
      component['splide']
    );
    expect(renderPaginationSpy).toHaveBeenCalledWith(
      component['paginationEl'],
      component['amountOfPages'],
      0,
      component['splide']
    );
  });

  it('should not call updatePrevNextButtons() and renderPagination() when this.splide.options.drag = false on mounted event', () => {
    const updatePrevNextButtonsSpy = vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const renderPaginationSpy = vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const component = new Carousel();
    component['splide'] = new Splide(getContainerEl(), { drag: false }); // actual implementation for verifying event emission
    component['registerSplideHandlers'](component['splide']);

    component['splide'].emit('mounted');
    expect(updatePrevNextButtonsSpy).not.toHaveBeenCalled();
    expect(renderPaginationSpy).not.toHaveBeenCalled();
  });

  it('should call updatePrevNextButtons(), updatePagination(), this.change.emit() and this.carouselChange.emit() with correct parameters on splide events', () => {
    const updatePrevNextButtonsSpy = vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const updatePaginationSpy = vi.spyOn(carouselUtils, 'updatePagination').mockImplementation(() => {});
    const changeEmitSpy = vi.fn();
    const component = new Carousel();
    component['amountOfPages'] = 2; // hasNavigation = true
    component['splide'] = new Splide(getContainerEl()); // actual implementation for verifying event emission
    component['update'] = { emit: changeEmitSpy };
    component['registerSplideHandlers'](component['splide']);

    component['splide'].emit('move', 1, 0);
    expect(updatePrevNextButtonsSpy).toHaveBeenCalledWith(
      component['btnPrev'],
      component['btnNext'],
      component['splide']
    );
    expect(updatePaginationSpy).toHaveBeenCalledWith(component['paginationEl'], 2, 1);
    expect(changeEmitSpy).toHaveBeenCalledWith({ activeIndex: 1, previousIndex: 0 });
  });

  it('should update slide status live region on moved event using page count', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const component = new Carousel();
    component['amountOfPages'] = 8;
    component['slides'] = Array.from({ length: 10 }, () => document.createElement('div'));
    component['slideStatusEl'] = document.createElement('div');
    component['splide'] = new Splide(getContainerEl(), { i18n: { slideLabel: 'Slide %s of %s' } });
    component['registerSplideHandlers'](component['splide']);

    expect(component['slideStatusEl'].textContent).toBe('');
    component['splide'].emit('moved', 2);
    expect(component['slideStatusEl'].textContent).toBe('Slide 3 of 8');
  });

  it('should use DEFAULT_SLIDE_LABEL when i18n.slideLabel is not set on moved event', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const component = new Carousel();
    component['amountOfPages'] = 3;
    component['slideStatusEl'] = document.createElement('div');
    component['splide'] = new Splide(getContainerEl());
    component['registerSplideHandlers'](component['splide']);

    component['splide'].emit('moved', 0);
    expect(component['slideStatusEl'].textContent).toBe('1 of 3');
  });

  it('should not update slide status live region on moved when suppressNextStatusAnnounce is set', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const component = new Carousel();
    component['amountOfPages'] = 5;
    component['slideStatusEl'] = document.createElement('div');
    component['splide'] = new Splide(getContainerEl());
    component['registerSplideHandlers'](component['splide']);
    component['suppressNextStatusAnnounce'] = true;

    component['splide'].emit('moved', 1);
    expect(component['slideStatusEl'].textContent).toBe('');
    expect(component['suppressNextStatusAnnounce']).toBe(false);
  });

  it('should call this.splide.mount()', () => {
    const mountSpy: (_: any, __: any) => Splide = vi.fn();
    const splide = { ...splideMock, mount: mountSpy } as Splide;
    const component = new Carousel();

    component['registerSplideHandlers'](splide);
    expect(mountSpy).toHaveBeenCalledWith();
  });
});

describe('controls bar', () => {
  const getSplide = (): Splide => new Splide(getContainerEl(), { i18n: { pageX: 'Page %s', slideX: 'Slide %s' } });

  it('should call renderBullets() instead of renderPagination() with correct parameters on mounted event', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const renderPaginationSpy = vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const renderBulletsSpy = vi.spyOn(carouselUtils, 'renderBullets').mockImplementation(() => {});
    const component = new Carousel();
    component.controlsLayout = 'bar';
    component['amountOfPages'] = 3;
    component['paginationEl'] = document.createElement('div');
    component['splide'] = getSplide();
    component['registerSplideHandlers'](component['splide']);

    expect(renderBulletsSpy).toHaveBeenCalledWith(component['paginationEl'], 3, 0, 'Page %s');
    expect(renderPaginationSpy).not.toHaveBeenCalled();
  });

  it('should call renderBullets() with the label for slides when focusOnCenterSlide is true', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    const renderBulletsSpy = vi.spyOn(carouselUtils, 'renderBullets').mockImplementation(() => {});
    const component = new Carousel();
    component.controlsLayout = 'bar';
    component.focusOnCenterSlide = true;
    component['slides'] = Array.from({ length: 4 }, () => document.createElement('div'));
    component['paginationEl'] = document.createElement('div');
    component['splide'] = getSplide();
    component['registerSplideHandlers'](component['splide']);

    expect(renderBulletsSpy).toHaveBeenCalledWith(component['paginationEl'], 4, 0, 'Slide %s');
  });

  it('should not call renderBullets() as long as splide is not initialized', () => {
    const renderPaginationSpy = vi.spyOn(carouselUtils, 'renderPagination').mockImplementation(() => {});
    const renderBulletsSpy = vi.spyOn(carouselUtils, 'renderBullets').mockImplementation(() => {});
    const component = new Carousel();
    component.controlsLayout = 'bar';

    component['updateAmountOfPages']();
    expect(renderBulletsSpy).not.toHaveBeenCalled();
    expect(renderPaginationSpy).not.toHaveBeenCalled();
  });

  it('should call updateBullets() instead of updatePagination() with correct parameters on move event', () => {
    vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
    vi.spyOn(carouselUtils, 'renderBullets').mockImplementation(() => {});
    const updatePaginationSpy = vi.spyOn(carouselUtils, 'updatePagination').mockImplementation(() => {});
    const updateBulletsSpy = vi.spyOn(carouselUtils, 'updateBullets').mockImplementation(() => {});
    const component = new Carousel();
    component.controlsLayout = 'bar';
    component['amountOfPages'] = 2;
    component['splide'] = getSplide();
    component['update'] = { emit: vi.fn() };
    component['registerSplideHandlers'](component['splide']);

    component['splide'].emit('move', 1, 0);
    expect(updateBulletsSpy).toHaveBeenCalledWith(component['paginationEl'], 2, 1);
    expect(updatePaginationSpy).not.toHaveBeenCalled();
  });

  describe('syncPrevNextButtons()', () => {
    const initComponent = (controlsLayout?: Carousel['controlsLayout']): Carousel => {
      vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
      const component = new Carousel();
      if (controlsLayout) {
        component.controlsLayout = controlsLayout;
      }
      component['btnPrev'] = Object.assign(document.createElement('div'), { disabled: true }) as any;
      component['btnNext'] = Object.assign(document.createElement('div'), { disabled: false }) as any;

      return component;
    };

    it('should mark the disabled button, which its hover style depends on', () => {
      const component = initComponent('bar');

      component['syncPrevNextButtons']();
      expect(component['btnPrev'].classList.contains('control--disabled')).toBe(true);
      expect(component['btnNext'].classList.contains('control--disabled')).toBe(false);

      component['btnPrev'].disabled = false;
      component['btnNext'].disabled = true;
      component['syncPrevNextButtons']();
      expect(component['btnPrev'].classList.contains('control--disabled')).toBe(false);
      expect(component['btnNext'].classList.contains('control--disabled')).toBe(true);
    });

    it('should not mark the buttons above the slides', () => {
      const component = initComponent();

      component['syncPrevNextButtons']();
      expect(component['btnPrev'].classList.contains('control--disabled')).toBe(false);
    });

    it('should not throw as long as the buttons are not rendered', () => {
      const component = initComponent('bar');
      component['btnPrev'] = undefined;
      component['btnNext'] = undefined;

      expect(() => component['syncPrevNextButtons']()).not.toThrow();
    });
  });

  describe('color scheme', () => {
    let intersectionCallback: IntersectionObserverCallback;
    const observeSpy = vi.fn();
    const disconnectSpy = vi.fn();
    let intersectionObserverSpy: ReturnType<typeof vi.fn>;
    const originalIntersectionObserver = window.IntersectionObserver;

    beforeEach(() => {
      observeSpy.mockClear();
      disconnectSpy.mockClear();
      // IntersectionObserver isn't available in jsdom
      // biome-ignore lint/complexity/useArrowFunction: vitest requires normal function
      intersectionObserverSpy = vi.fn().mockImplementation(function (callback: IntersectionObserverCallback) {
        intersectionCallback = callback;
        return { observe: observeSpy, unobserve: vi.fn(), disconnect: disconnectSpy };
      });
      window.IntersectionObserver = intersectionObserverSpy as any;
    });

    afterEach(() => {
      window.IntersectionObserver = originalIntersectionObserver;
      document.body.replaceChildren();
    });

    const initComponent = (): Carousel => {
      const component = new Carousel();
      component.host = document.createElement('p-carousel');
      component['splide'] = { Components: { Elements: { slides: [] } } } as unknown as Splide;
      component['controlsEl'] = document.createElement('div');
      component['controlsEl'].style.bottom = '32px';
      // getComputedStyle() only resolves the position of connected elements, like in a browser
      document.body.append(component['controlsEl']);
      component['sentinelEl'] = document.createElement('div');

      return component;
    };

    const emitIntersection = (isIntersecting: boolean, top: number): void =>
      intersectionCallback(
        [{ isIntersecting, boundingClientRect: { top } } as IntersectionObserverEntry],
        {} as IntersectionObserver
      );

    it('should observe the sentinel with the position the controls bar sticks to as bottom margin', () => {
      const component = initComponent();

      component['observeControls']();
      expect(intersectionObserverSpy).toHaveBeenCalledWith(expect.any(Function), {
        rootMargin: '0px 0px -32px 0px',
      });
      expect(observeSpy).toHaveBeenCalledWith(component['sentinelEl']);
    });

    it('should not observe the same sentinel again', () => {
      const component = initComponent();

      component['observeControls']();
      component['observeControls']();
      expect(intersectionObserverSpy).toHaveBeenCalledTimes(1);
    });

    it('should not observe without sentinel', () => {
      const component = initComponent();
      component['sentinelEl'] = undefined;

      component['observeControls']();
      expect(intersectionObserverSpy).not.toHaveBeenCalled();
    });

    it('should disconnect and reset the color scheme when the sentinel is gone', () => {
      vi.spyOn(carouselUtils, 'getColorSchemeBelowControls').mockReturnValue('dark');
      const component = initComponent();
      component['observeControls']();
      emitIntersection(false, 500);
      expect(component['controlsEl'].style.getPropertyValue('--_p-carousel-a')).toBe('dark');

      component['sentinelEl'] = null;
      component['observeControls']();
      expect(disconnectSpy).toHaveBeenCalledWith();
      expect(component['controlsEl'].style.getPropertyValue('--_p-carousel-a')).toBe('');
    });

    it('should observe anew after disconnectedCallback', () => {
      const component = initComponent();
      component.host = document.createElement('p-carousel');
      component['splide'].destroy = vi.fn() as any;
      component['observeControls']();

      component.disconnectedCallback();
      expect(disconnectSpy).toHaveBeenCalledWith();

      component['observeControls']();
      expect(intersectionObserverSpy).toHaveBeenCalledTimes(2);
    });

    it.each<[boolean, number, string | undefined, string]>([
      [false, 500, 'dark', 'dark'], // end of the slides is below the position the controls bar sticks to
      [false, 500, undefined, ''], // slides below the controls bar differ in their color scheme
      [true, 500, 'dark', ''], // end of the slides is above the position the controls bar sticks to
      [false, -500, 'dark', ''], // carousel is above the viewport
      [false, 0, 'dark', ''], // sentinel without a layout box
    ])(
      'should for isIntersecting: %s, top: %s and color scheme of the slides: %s set color scheme "%s"',
      (isIntersecting, top, colorScheme, expected) => {
        const spy = vi.spyOn(carouselUtils, 'getColorSchemeBelowControls').mockReturnValue(colorScheme);
        const component = initComponent();
        component['slides'] = [document.createElement('div')];
        component['observeControls']();

        emitIntersection(isIntersecting, top);
        expect(component['controlsEl'].style.getPropertyValue('--_p-carousel-a')).toBe(expected);
        if (!isIntersecting && top > 0) {
          expect(spy).toHaveBeenCalledWith(component['controlsEl'], [], component['slides']);
        } else {
          expect(spy).not.toHaveBeenCalled();
        }
      }
    );

    it('should leave a color scheme the slides share with the page to inheritance', () => {
      vi.spyOn(carouselUtils, 'getColorSchemeBelowControls').mockReturnValue('dark');
      const component = initComponent();
      component['slides'] = [document.createElement('div')];
      component['observeControls']();
      emitIntersection(false, 500);
      expect(component['controlsEl'].style.getPropertyValue('--_p-carousel-a')).toBe('dark');

      // the page, and with it the host, changes to the color scheme of the slides
      const getComputedStyle = window.getComputedStyle;
      vi.spyOn(window, 'getComputedStyle').mockImplementation((el) =>
        el === component.host ? ({ colorScheme: 'dark' } as CSSStyleDeclaration) : getComputedStyle(el)
      );
      emitIntersection(false, 500);
      expect(component['controlsEl'].style.getPropertyValue('--_p-carousel-a')).toBe('');
    });

    it('should update the color scheme on moved event', () => {
      vi.spyOn(carouselUtils, 'updatePrevNextButtons').mockImplementation(() => {});
      vi.spyOn(carouselUtils, 'renderBullets').mockImplementation(() => {});
      const spy = vi.spyOn(carouselUtils, 'getColorSchemeBelowControls').mockReturnValue('dark');
      const component = initComponent();
      component.controlsLayout = 'bar';
      component['slideStatusEl'] = document.createElement('div');
      component['splide'] = getSplide();
      component['registerSplideHandlers'](component['splide']);
      component['observeControls']();
      emitIntersection(false, 500);

      spy.mockReturnValue('light');
      component['splide'].emit('moved', 1);
      expect(component['controlsEl'].style.getPropertyValue('--_p-carousel-a')).toBe('light');
    });

    it.each<[Carousel['controlsBackground'], Carousel['controlsLayout'], string]>([
      ['frosted', 'edges', 'dark'], // frosted buttons above the slides
      ['frosted', 'bar', ''],
      ['surface', 'edges', ''],
      ['frosted', 'header', ''],
    ])(
      'should for controlsBackground: %s and controlsLayout: %s set color scheme "%s" on the prev/next buttons without a floating controls bar',
      (controlsBackground, controlsLayout, expected) => {
        const spy = vi.spyOn(carouselUtils, 'getColorSchemeBelowControls').mockReturnValue('dark');
        const component = initComponent();
        component.controlsBackground = controlsBackground;
        component.controlsLayout = controlsLayout;
        component['sentinelEl'] = undefined;
        component['btnPrev'] = document.createElement('div') as any;
        component['btnNext'] = document.createElement('div') as any;
        // left over from another layout
        component['btnPrev'].style.setProperty('--_p-carousel-a', 'light');

        component['observeControls']();
        expect(component['btnPrev'].style.getPropertyValue('--_p-carousel-a')).toBe(expected);
        expect(component['btnNext'].style.getPropertyValue('--_p-carousel-a')).toBe(expected);
        expect(component['controlsEl'].style.getPropertyValue('--_p-carousel-a')).toBe('');
        if (expected) {
          expect(spy).toHaveBeenCalledWith(component['btnPrev'], [], component['slides']);
          expect(spy).toHaveBeenCalledWith(component['btnNext'], [], component['slides']);
          expect(spy).toHaveBeenCalledTimes(2);
        } else {
          expect(spy).not.toHaveBeenCalled();
        }
      }
    );

    it('should not fail without a controls bar, as with the edges layout without pagination', () => {
      const spy = vi.spyOn(carouselUtils, 'getColorSchemeBelowControls').mockReturnValue('dark');
      const component = initComponent();
      component.controlsBackground = 'frosted';
      component.controlsLayout = 'edges';
      component['sentinelEl'] = undefined;
      component['controlsEl'] = undefined;
      component['btnPrev'] = document.createElement('div') as any;

      component['observeControls']();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(component['btnPrev'].style.getPropertyValue('--_p-carousel-a')).toBe('dark');
    });
  });

  describe('onBulletClick()', () => {
    const initComponent = (): { component: Carousel; goSpy: ReturnType<typeof vi.fn> } => {
      const goSpy = vi.fn();
      const component = new Carousel();
      component['splide'] = { go: goSpy as any } as Splide;
      component['paginationEl'] = document.createElement('div');
      carouselUtils.renderBullets(component['paginationEl'], 3, 0, 'Page %s');

      return { component, goSpy };
    };

    it('should call this.splide.go() with the index of the clicked bullet', () => {
      const { component, goSpy } = initComponent();

      component['onBulletClick']({ target: component['paginationEl'].children[2] } as unknown as MouseEvent);
      expect(goSpy).toHaveBeenCalledWith(2);
    });

    it('should not call this.splide.go() when the click was not on a bullet', () => {
      const { component, goSpy } = initComponent();

      component['onBulletClick']({ target: component['paginationEl'] } as unknown as MouseEvent);
      expect(goSpy).not.toHaveBeenCalled();
    });
  });

  describe('onSplideFocusIn()', () => {
    const initComponent = (
      index: number,
      visibleSlides: number[],
      opts?: { focusOnCenterSlide?: boolean; perPage?: number }
    ): {
      component: Carousel;
      slides: HTMLElement[];
      control: HTMLElement;
      goSpy: ReturnType<typeof vi.fn>;
      slideNextSpy: ReturnType<typeof vi.spyOn>;
    } => {
      const goSpy = vi.fn();
      const slideNextSpy = vi.spyOn(carouselUtils, 'slideNext').mockImplementation(() => {});
      const component = new Carousel();
      component.host = document.createElement('p-carousel');
      component.host.attachShadow({ mode: 'open' });
      component.focusOnCenterSlide = !!opts?.focusOnCenterSlide;

      const control = document.createElement('button');
      const container = document.createElement('div');
      const slides = Array.from(Array(5), (_, i) => {
        const slide = document.createElement('div');
        const slot = document.createElement('slot');
        slot.assignedElements = () => [document.createElement('div')];
        slide.append(slot);
        slide.classList.toggle('is-visible', visibleSlides.includes(i));
        vi.spyOn(slide, 'focus');
        return slide;
      });
      container.append(...slides);
      component.host.shadowRoot.append(control, container);
      component['container'] = container;
      component['splide'] = {
        index,
        go: goSpy as any,
        options: { perPage: opts?.perPage ?? 1 },
        Components: { Elements: { slides } },
      } as unknown as Splide;

      return { component, slides, control, goSpy, slideNextSpy };
    };
    const focusIn = (component: Carousel, target: HTMLElement, relatedTarget: HTMLElement | null = null): void =>
      component['onSplideFocusIn']({ target, relatedTarget } as unknown as FocusEvent & { target: HTMLElement });

    it('should focus the active slide when the focus moves on from a control to the first slide', () => {
      const { component, slides, control, goSpy } = initComponent(2, [2]);

      focusIn(component, slides[0], control);
      expect(slides[2].focus).toHaveBeenCalledWith();
      expect(goSpy).not.toHaveBeenCalled();
    });

    it('should not move the focus on when the first slide is the active one', () => {
      const { component, slides, control, goSpy, slideNextSpy } = initComponent(0, [0]);

      focusIn(component, slides[0], control);
      expect(slides[0].focus).not.toHaveBeenCalled();
      expect(goSpy).not.toHaveBeenCalled();
      expect(slideNextSpy).not.toHaveBeenCalled();
    });

    it('should call this.splide.go() with the index of a focused slide before the active one', () => {
      const { component, slides, goSpy } = initComponent(3, [3]);

      focusIn(component, slides[0], document.createElement('a'));
      expect(slides[3].focus).not.toHaveBeenCalled();
      expect(goSpy).toHaveBeenCalledWith(0);

      focusIn(component, slides[1], slides[2]);
      expect(goSpy).toHaveBeenLastCalledWith(1);
    });

    it('should call slideNext() when the focused slide follows the visible ones', () => {
      const { component, slides, goSpy, slideNextSpy } = initComponent(0, [0, 1], { perPage: 2 });

      focusIn(component, slides[1]);
      expect(slideNextSpy).not.toHaveBeenCalled();

      focusIn(component, slides[2]);
      expect(slideNextSpy).toHaveBeenCalledWith(component['splide'], component['amountOfPages'], false);
      expect(goSpy).not.toHaveBeenCalled();
    });

    it('should call this.splide.go() with the index that makes a focused slide further ahead the last visible one', () => {
      const { component, slides, goSpy, slideNextSpy } = initComponent(0, [0, 1], { perPage: 2 });

      focusIn(component, slides[4]);
      expect(goSpy).toHaveBeenCalledWith(3);
      expect(slideNextSpy).not.toHaveBeenCalled();
    });

    it('should call slideNext() for the next slide and this.splide.go() for one further ahead when focusOnCenterSlide is true', () => {
      const { component, slides, goSpy, slideNextSpy } = initComponent(1, [0, 1, 2], { focusOnCenterSlide: true });

      focusIn(component, slides[2]);
      expect(slideNextSpy).toHaveBeenCalledWith(component['splide'], component['amountOfPages'], true);
      expect(goSpy).not.toHaveBeenCalled();

      focusIn(component, slides[4]);
      expect(goSpy).toHaveBeenCalledWith(4);
    });
  });
});

describe('observeBreakpointChange()', () => {
  it('should not call observeBreakpointChange() if slidesPerPage is a number', () => {
    const spy = vi.spyOn(breakpointObserverUtils, 'observeBreakpointChange');
    const component = new Carousel();
    component.slidesPerPage = 1;

    component['observeBreakpointChange']();
    expect(spy).not.toHaveBeenCalled();
  });

  it('should call observeBreakpointChange() with correct parameters if slidesPerPage is an object', () => {
    const spy = vi.spyOn(breakpointObserverUtils, 'observeBreakpointChange');
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    component.slidesPerPage = { base: 2, m: 3 };

    component['observeBreakpointChange']();
    expect(spy).toHaveBeenCalledWith(component.host, component['updateAmountOfPages']);
  });
});

describe('updateSlidesAndPagination()', () => {
  it('should call getSlides() with correct parameter and set this.slides', () => {
    const slide1 = document.createElement('div');
    slide1.id = 'slide1';
    const slide2 = document.createElement('div');
    slide2.id = 'slide2';
    const getSlidesMock = [slide1, slide2];
    const spy = vi.spyOn(carouselUtils, 'getSlidesAndAddAttributes').mockReturnValue(getSlidesMock);
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    expect(component['slides']).toEqual([]);

    component['updateSlidesAndPagination']();
    expect(spy).toHaveBeenCalledWith(component.host);
    expect(component['slides']).toBe(getSlidesMock);
  });

  it('should call this.updateAmountOfPages()', () => {
    vi.spyOn(carouselUtils, 'getSlidesAndAddAttributes').mockImplementation(() => []);
    const component = new Carousel();
    const spy = vi.spyOn(component, 'updateAmountOfPages' as any);

    component['updateSlidesAndPagination']();
    expect(spy).toHaveBeenCalledWith();
  });
});

describe('updateAmountOfPages()', () => {
  it('should call getCurrentMatchingBreakpointValue() and getAmountOfPages() with correct parameters and set this.amountOfPages', () => {
    const getAmountOfPagesSpy = vi.spyOn(carouselUtils, 'getAmountOfPages').mockReturnValue(5);
    const getCurrentMatchingBreakpointValueSpy = vi
      .spyOn(breakpointObserverUtilsUtils, 'getCurrentMatchingBreakpointValue')
      .mockReturnValue(11);
    const mathRoundSpy = vi.spyOn(Math, 'round').mockReturnValue(12);
    const component = new Carousel();
    component.slidesPerPage = 1;
    component['slides'] = new Array(2);
    expect(component['amountOfPages']).toBeUndefined();

    component['updateAmountOfPages']();
    expect(getCurrentMatchingBreakpointValueSpy).toHaveBeenCalledWith(1);
    expect(mathRoundSpy).toHaveBeenCalledWith(11);
    expect(getAmountOfPagesSpy).toHaveBeenCalledWith(2, 12);
    expect(component['amountOfPages']).toBe(5);
  });

  it('should call getCurrentMatchingBreakpointValue() and getAmountOfPages() with correct parameters and set this.amountOfPages for slidesPerPage=auto', () => {
    const getAmountOfPagesSpy = vi.spyOn(carouselUtils, 'getAmountOfPages').mockReturnValue(5);
    const getCurrentMatchingBreakpointValueSpy = vi.spyOn(
      breakpointObserverUtilsUtils,
      'getCurrentMatchingBreakpointValue'
    );
    const mathRoundSpy = vi.spyOn(Math, 'round').mockReturnValue(12);
    const component = new Carousel();
    component.slidesPerPage = 'auto';
    component['slides'] = new Array(2);
    expect(component['amountOfPages']).toBeUndefined();

    component['updateAmountOfPages']();
    expect(getCurrentMatchingBreakpointValueSpy).not.toHaveBeenCalledWith();
    expect(mathRoundSpy).not.toHaveBeenCalled();
    expect(getAmountOfPagesSpy).toHaveBeenCalledWith(2, 1); // 'auto' causes a value of 1
    expect(component['amountOfPages']).toBe(5);
  });

  it('should call renderPagination() with correct parameters', () => {
    vi.spyOn(carouselUtils, 'getAmountOfPages').mockReturnValue(5);
    const spy = vi.spyOn(carouselUtils, 'renderPagination');
    const refreshSpy: () => Splide = vi.fn();
    const component = new Carousel();
    component['slides'] = new Array(2);
    component['splide'] = { index: 1, refresh: refreshSpy } as Splide;

    component['updateAmountOfPages']();
    expect(spy).toHaveBeenCalledWith(component['paginationEl'], 5, 1, component['splide']);
  });

  it('should call this.splide.refresh()', () => {
    vi.spyOn(carouselUtils, 'getAmountOfPages').mockReturnValue(5);
    const refreshSpy: () => Splide = vi.fn();
    const component = new Carousel();
    component['splide'] = { refresh: refreshSpy } as Splide;

    component['updateAmountOfPages']();
    expect(refreshSpy).toHaveBeenCalledWith();
  });
});

describe('splideOptionsHandler()', () => {
  const initComponent = (index = 2) => {
    const component = new Carousel();
    component.host = document.createElement('p-carousel');
    component['slides'] = Array.from({ length: 6 }, () => document.createElement('div'));
    component['splide'] = { ...splideMock, index, destroy: vi.fn() } as any;
    const destroySpy = component['splide'].destroy;
    const initSplideSpy = vi.spyOn(component, 'initSplide' as any).mockImplementation(() => {});
    const updateAmountOfPagesSpy = vi.spyOn(component, 'updateAmountOfPages' as any).mockImplementation(() => {});

    return { component, destroySpy, initSplideSpy, updateAmountOfPagesSpy };
  };

  // slidesPerPage, rewind, trimSpace, focusOnCenterSlide and intl are all watched by it
  it.each<[unknown, unknown]>([
    [3, 1],
    [{ base: 1, s: 2 }, 1],
    [true, false],
    [{ next: 'Weiter' }, undefined],
    [{ next: 'Weiter' }, { next: 'Next' }],
    ["{ next: 'Weiter' }", "{ next: 'Next' }"],
  ])(
    'should recreate the splide instance with the current index and call this.updateAmountOfPages() for newValue: %j and oldValue: %j',
    (newValue, oldValue) => {
      const { component, destroySpy, initSplideSpy, updateAmountOfPagesSpy } = initComponent();

      component.splideOptionsHandler(newValue, oldValue);

      expect(destroySpy).toHaveBeenCalledWith();
      expect(initSplideSpy).toHaveBeenCalledWith(2);
      expect(updateAmountOfPagesSpy).toHaveBeenCalledWith();
    }
  );

  it.each<[unknown, unknown]>([
    [
      { base: 1, s: 2 },
      { base: 1, s: 2 },
    ],
    [{ next: 'Weiter' }, { next: 'Weiter' }],
  ])(
    'should keep the splide instance for an object with the same content, newValue: %j and oldValue: %j',
    (newValue, oldValue) => {
      const { component, destroySpy, initSplideSpy, updateAmountOfPagesSpy } = initComponent();

      component.splideOptionsHandler(newValue, oldValue);

      expect(destroySpy).not.toHaveBeenCalled();
      expect(initSplideSpy).not.toHaveBeenCalled();
      expect(updateAmountOfPagesSpy).not.toHaveBeenCalled();
    }
  );

  // 6 slides: with 3 per page the last page starts at index 3, with focusOnCenterSlide the last slide is index 5
  it.each<[number, number, boolean, number]>([
    [5, 3, false, 3],
    [3, 3, false, 3],
    [5, 3, true, 5],
    [5, 1, false, 5],
    [5, 10, false, 0],
  ])(
    'should for index: %s, slidesPerPage: %s and focusOnCenterSlide: %s recreate the splide instance at index: %s',
    (index, slidesPerPage, focusOnCenterSlide, expectedIndex) => {
      const { component, initSplideSpy } = initComponent(index);
      component.slidesPerPage = slidesPerPage;
      component.focusOnCenterSlide = focusOnCenterSlide;

      component.splideOptionsHandler(slidesPerPage, 2);

      expect(initSplideSpy).toHaveBeenCalledWith(expectedIndex);
    }
  );

  it('should call this.updateAmountOfPages() only before splide is initialized', () => {
    const component = new Carousel();
    const initSplideSpy = vi.spyOn(component, 'initSplide' as any).mockImplementation(() => {});
    const updateAmountOfPagesSpy = vi.spyOn(component, 'updateAmountOfPages' as any).mockImplementation(() => {});

    component.splideOptionsHandler(3, 1);

    expect(initSplideSpy).not.toHaveBeenCalled();
    expect(updateAmountOfPagesSpy).toHaveBeenCalledWith();
  });
});

describe('active slide control', () => {
  it('should move the slider to the new active slide index', () => {
    const component = new Carousel();
    component['splide'] = { go: vi.fn() } as any;

    component.activeSlideHandler(3);

    expect(component['splide'].go).toHaveBeenCalledWith(3);
  });

  it('should not throw when activeSlideIndex changes before splide is initialized', () => {
    const component = new Carousel();

    expect(() => component.activeSlideHandler(3)).not.toThrow();
  });

  it('should not re-render when only activeSlideIndex changes', () => {
    const component = new Carousel();

    expect(component.componentShouldUpdate({ activeSlideIndex: { newVal: 2, oldVal: 0 } })).toBe(false);
  });

  it('should re-render when another prop changes value', () => {
    const component = new Carousel();

    expect(component.componentShouldUpdate({ headingSize: { newVal: 'medium', oldVal: 'x-large' } })).toBe(true);
  });

  it('should re-render when another prop changes together with activeSlideIndex', () => {
    const component = new Carousel();

    expect(
      component.componentShouldUpdate({
        activeSlideIndex: { newVal: 2, oldVal: 0 },
        headingSize: { newVal: 'medium', oldVal: 'x-large' },
      })
    ).toBe(true);
  });

  it('should not re-render when another prop keeps the same value', () => {
    const component = new Carousel();

    expect(component.componentShouldUpdate({ headingSize: { newVal: 'medium', oldVal: 'medium' } })).toBe(false);
  });
});
