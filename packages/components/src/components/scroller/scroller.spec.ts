import { vi, describe, it, expect, beforeEach } from 'vitest';
import * as a11yUtils from '../../utils/a11y/a11y';
import * as attachComponentCssUtils from '../../utils/jss';
import * as jsonUtils from '../../utils/json';
import * as validatePropsUtils from '../../utils/validation/validateProps';
import { Scroller } from './scroller';

const initComponent = (): Scroller => {
  const component = new Scroller();
  component.host = document.createElement('p-scroller');
  component.host.attachShadow({ mode: 'open' });

  const scrollArea = document.createElement('div');
  const sentinelLeft = document.createElement('span');
  const sentinelRight = document.createElement('span');

  scrollArea.appendChild(sentinelLeft);
  scrollArea.appendChild(sentinelRight);
  component.host.shadowRoot.appendChild(scrollArea);

  component['scrollArea'] = scrollArea;
  component['sentinelLeft'] = sentinelLeft;
  component['sentinelRight'] = sentinelRight;

  return component;
};

describe('initIntersectionObserver()', () => {
  let mockObserve: ReturnType<typeof vi.fn>;
  let mockDisconnect: ReturnType<typeof vi.fn>;
  let intersectionCallback: IntersectionObserverCallback;

  beforeEach(() => {
    mockObserve = vi.fn();
    mockDisconnect = vi.fn();

    // IntersectionObserver isn't available in jsdom
    // biome-ignore lint/complexity/useArrowFunction: vitest requires normal function
    window.IntersectionObserver = vi.fn().mockImplementation(function (callback: IntersectionObserverCallback) {
      intersectionCallback = callback;
      return {
        observe: mockObserve,
        unobserve: vi.fn(),
        disconnect: mockDisconnect,
      };
    }) as any;
  });

  it('should create IntersectionObserver with scrollArea as root and threshold 0.1', () => {
    const component = initComponent();

    component['initIntersectionObserver']();

    expect(window.IntersectionObserver).toHaveBeenCalledWith(expect.any(Function), {
      root: component['scrollArea'],
      threshold: 0.1,
    });
  });

  it('should observe sentinelLeft and sentinelRight', () => {
    const component = initComponent();

    component['initIntersectionObserver']();

    expect(mockObserve).toHaveBeenCalledTimes(2);
    expect(mockObserve).toHaveBeenCalledWith(component['sentinelLeft']);
    expect(mockObserve).toHaveBeenCalledWith(component['sentinelRight']);
  });

  it('should set isIndicatorPrevVisible to false when sentinelLeft is intersecting', () => {
    const component = initComponent();
    component['isIndicatorPrevVisible'] = true;

    component['initIntersectionObserver']();

    intersectionCallback(
      [
        { target: component['sentinelLeft'], isIntersecting: true, boundingClientRect: { width: 4 } },
      ] as unknown as IntersectionObserverEntry[],
      {} as IntersectionObserver
    );

    expect(component['isIndicatorPrevVisible']).toBe(false);
  });

  it('should set isIndicatorPrevVisible to true when sentinelLeft is not intersecting', () => {
    const component = initComponent();
    component['isIndicatorPrevVisible'] = false;

    component['initIntersectionObserver']();

    intersectionCallback(
      [
        { target: component['sentinelLeft'], isIntersecting: false, boundingClientRect: { width: 4 } },
      ] as unknown as IntersectionObserverEntry[],
      {} as IntersectionObserver
    );

    expect(component['isIndicatorPrevVisible']).toBe(true);
  });

  it('should set isIndicatorNextVisible to false when sentinelRight is intersecting', () => {
    const component = initComponent();
    component['isIndicatorNextVisible'] = true;

    component['initIntersectionObserver']();

    intersectionCallback(
      [
        { target: component['sentinelRight'], isIntersecting: true, boundingClientRect: { width: 4 } },
      ] as unknown as IntersectionObserverEntry[],
      {} as IntersectionObserver
    );

    expect(component['isIndicatorNextVisible']).toBe(false);
  });

  it('should set isIndicatorNextVisible to true when sentinelRight is not intersecting', () => {
    const component = initComponent();
    component['isIndicatorNextVisible'] = false;

    component['initIntersectionObserver']();

    intersectionCallback(
      [
        { target: component['sentinelRight'], isIntersecting: false, boundingClientRect: { width: 4 } },
      ] as unknown as IntersectionObserverEntry[],
      {} as IntersectionObserver
    );

    expect(component['isIndicatorNextVisible']).toBe(true);
  });

  it('should handle both sentinels in a single callback invocation', () => {
    const component = initComponent();

    component['initIntersectionObserver']();

    intersectionCallback(
      [
        { target: component['sentinelLeft'], isIntersecting: false, boundingClientRect: { width: 4 } },
        { target: component['sentinelRight'], isIntersecting: true, boundingClientRect: { width: 4 } },
      ] as unknown as IntersectionObserverEntry[],
      {} as IntersectionObserver
    );

    expect(component['isIndicatorPrevVisible']).toBe(true);
    expect(component['isIndicatorNextVisible']).toBe(false);
  });

  it.each([true, false])(
    'should keep isIndicatorPrevVisible and isIndicatorNextVisible at %s when sentinels have no layout box',
    (isVisible) => {
      const component = initComponent();
      component['isIndicatorPrevVisible'] = isVisible;
      component['isIndicatorNextVisible'] = isVisible;

      component['initIntersectionObserver']();

      intersectionCallback(
        [
          { target: component['sentinelLeft'], isIntersecting: false, boundingClientRect: { width: 0 } },
          { target: component['sentinelRight'], isIntersecting: false, boundingClientRect: { width: 0 } },
        ] as unknown as IntersectionObserverEntry[],
        {} as IntersectionObserver
      );

      expect(component['isIndicatorPrevVisible']).toBe(isVisible);
      expect(component['isIndicatorNextVisible']).toBe(isVisible);
    }
  );

  it('should store the IntersectionObserver instance', () => {
    const component = initComponent();

    component['initIntersectionObserver']();

    expect(component['intersectionObserver']).toBeDefined();
    expect(component['intersectionObserver'].observe).toBeDefined();
  });
});

describe('initResizeObserver()', () => {
  let mockObserve: ReturnType<typeof vi.fn>;
  let resizeCallback: ResizeObserverCallback;

  beforeEach(() => {
    mockObserve = vi.fn();

    // ResizeObserver isn't available in jsdom
    // biome-ignore lint/complexity/useArrowFunction: vitest requires normal function
    global.ResizeObserver = vi.fn().mockImplementation(function (callback: ResizeObserverCallback) {
      resizeCallback = callback;
      return { observe: mockObserve, unobserve: vi.fn(), disconnect: vi.fn() };
    });
  });

  it('should create ResizeObserver and observe scrollArea', () => {
    const component = initComponent();

    component['initResizeObserver']();

    expect(global.ResizeObserver).toHaveBeenCalledWith(expect.any(Function));
    expect(mockObserve).toHaveBeenCalledTimes(1);
    expect(mockObserve).toHaveBeenCalledWith(component['scrollArea']);
  });

  it('should observe sentinelLeft and sentinelRight anew when scrollArea is resized', () => {
    const component = initComponent();
    const calls: string[] = [];
    const getSentinelName = (el: Element): string => (el === component['sentinelLeft'] ? 'left' : 'right');
    component['intersectionObserver'] = {
      observe: (el: Element) => calls.push(`observe ${getSentinelName(el)}`),
      unobserve: (el: Element) => calls.push(`unobserve ${getSentinelName(el)}`),
    } as unknown as IntersectionObserver;

    component['initResizeObserver']();
    expect(calls).toEqual([]);

    resizeCallback([] as unknown as ResizeObserverEntry[], {} as ResizeObserver);

    expect(calls).toEqual(['unobserve left', 'observe left', 'unobserve right', 'observe right']);
  });
});

describe('render', () => {
  beforeEach(() => {
    vi.spyOn(validatePropsUtils, 'validateProps').mockImplementation(() => {});
    vi.spyOn(attachComponentCssUtils, 'attachComponentCss').mockImplementation(() => {});
  });

  it('should call parseAndGetAriaAttributes() with aria prop during render', () => {
    const spy = vi.spyOn(a11yUtils, 'parseAndGetAriaAttributes');
    const component = initComponent();
    component.aria = {
      role: 'tablist',
      'aria-label': 'Section tabs',
      'aria-description': 'Switch between content sections',
    };

    component.render();

    expect(spy).toHaveBeenCalledWith({
      role: 'tablist',
      'aria-label': 'Section tabs',
      'aria-description': 'Switch between content sections',
    });
  });
});

describe('scrollToPositionHandler()', () => {
  it('should call parseJSONAttribute() with scrollToPosition', () => {
    const spy = vi.spyOn(jsonUtils, 'parseJSONAttribute');
    const component = initComponent();
    component['scrollArea'].scrollTo = vi.fn();
    component.scrollToPosition = { scrollPosition: 200, isSmooth: true };

    component.scrollToPositionHandler();

    expect(spy).toHaveBeenCalledWith({ scrollPosition: 200, isSmooth: true });
  });

  it('should call scrollArea.scrollTo() with smooth behavior when isSmooth is true', () => {
    const component = initComponent();
    const scrollToSpy = vi.fn();
    component['scrollArea'].scrollTo = scrollToSpy;
    component.scrollToPosition = { scrollPosition: 300, isSmooth: true };

    component.scrollToPositionHandler();

    expect(scrollToSpy).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' });
  });

  it('should call scrollArea.scrollTo() with instant behavior when isSmooth is false', () => {
    const component = initComponent();
    const scrollToSpy = vi.fn();
    component['scrollArea'].scrollTo = scrollToSpy;
    component.scrollToPosition = { scrollPosition: 150, isSmooth: false };

    component.scrollToPositionHandler();

    expect(scrollToSpy).toHaveBeenCalledWith({ left: 150, behavior: 'instant' });
  });

  it('should call scrollArea.scrollTo() with instant behavior when isSmooth is undefined', () => {
    const component = initComponent();
    const scrollToSpy = vi.fn();
    component['scrollArea'].scrollTo = scrollToSpy;
    component.scrollToPosition = { scrollPosition: 100 };

    component.scrollToPositionHandler();

    expect(scrollToSpy).toHaveBeenCalledWith({ left: 100, behavior: 'instant' });
  });

  it('should not call scrollTo() when scrollArea is undefined', () => {
    const component = initComponent();
    const scrollToSpy = vi.fn();
    component['scrollArea'].scrollTo = scrollToSpy;
    component['scrollArea'] = undefined;
    component.scrollToPosition = { scrollPosition: 200, isSmooth: true };

    component.scrollToPositionHandler();

    expect(scrollToSpy).not.toHaveBeenCalled();
  });
});

describe('scroll()', () => {
  it('should call scrollBy() with negative left value and smooth behavior for direction "prev"', () => {
    const component = initComponent();
    const scrollBySpy = vi.fn();
    component['scrollArea'].scrollBy = scrollBySpy;
    Object.defineProperty(component['scrollArea'], 'offsetWidth', { value: 400 });

    component['scroll']('prev');

    expect(scrollBySpy).toHaveBeenCalledWith({ left: -200, behavior: 'smooth' });
  });

  it('should call scrollBy() with positive left value and smooth behavior for direction "next"', () => {
    const component = initComponent();
    const scrollBySpy = vi.fn();
    component['scrollArea'].scrollBy = scrollBySpy;
    Object.defineProperty(component['scrollArea'], 'offsetWidth', { value: 400 });

    component['scroll']('next');

    expect(scrollBySpy).toHaveBeenCalledWith({ left: 200, behavior: 'smooth' });
  });

  it('should use half of scrollArea offsetWidth as scroll distance', () => {
    const component = initComponent();
    const scrollBySpy = vi.fn();
    component['scrollArea'].scrollBy = scrollBySpy;
    Object.defineProperty(component['scrollArea'], 'offsetWidth', { value: 600 });

    component['scroll']('next');

    expect(scrollBySpy).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' });
  });
});
