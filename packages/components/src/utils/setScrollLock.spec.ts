import { afterEach, describe, expect, it, vi } from 'vitest';
import { setScrollLock } from './setScrollLock';

const addHost = (): HTMLElement => {
  const host = document.createElement('div');
  document.body.append(host);
  return host;
};

const getBodyOverflow = (): string => getComputedStyle(document.body).overflow;

afterEach(() => {
  // a host that is not connected any more no longer holds the lock, so any call releases the locks of the test
  document.body.innerHTML = '';
  setScrollLock(document.createElement('div'), false);
  document.adoptedStyleSheets = [];
  document.body.removeAttribute('style');
});

it('should lock the body while a host holds the lock', () => {
  const host = addHost();
  expect(getBodyOverflow()).toBe('visible');

  setScrollLock(host, true);
  expect(getBodyOverflow()).toBe('hidden');

  setScrollLock(host, false);
  expect(getBodyOverflow()).toBe('visible');
});

it('should lock the body with a stylesheet the document adopts, not with an inline style', () => {
  const host = addHost();

  setScrollLock(host, true);
  expect(document.body.getAttribute('style')).toBe(null);
  expect(document.adoptedStyleSheets.length).toBe(1);

  setScrollLock(host, false);
  expect(document.adoptedStyleSheets.length).toBe(0);
});

it('should leave the inline style of the body as it is', () => {
  const host = addHost();
  document.body.style.display = 'flex';
  document.body.style.overflow = 'scroll';

  setScrollLock(host, true);
  expect(getBodyOverflow()).toBe('hidden');
  expect(document.body.getAttribute('style')).toBe('display: flex; overflow: scroll;');

  setScrollLock(host, false);
  expect(getBodyOverflow()).toBe('scroll');
  expect(document.body.getAttribute('style')).toBe('display: flex; overflow: scroll;');
});

it('should keep the body locked when another script resets its inline overflow, as an older version does', () => {
  setScrollLock(addHost(), true);
  document.body.style.overflow = 'hidden';
  document.body.style.overflow = '';

  expect(getBodyOverflow()).toBe('hidden');
});

it('should keep the stylesheets another script has adopted', () => {
  const host = addHost();
  const otherSheet = new CSSStyleSheet();
  document.adoptedStyleSheets = [otherSheet];

  setScrollLock(host, true);
  expect(document.adoptedStyleSheets[0]).toBe(otherSheet);
  expect(document.adoptedStyleSheets.length).toBe(2);

  setScrollLock(host, false);
  expect(document.adoptedStyleSheets).toEqual([otherSheet]);
});

it('should adopt its stylesheet again after another script has replaced the adopted stylesheets', () => {
  setScrollLock(addHost(), true);
  document.adoptedStyleSheets = [];
  expect(getBodyOverflow()).toBe('visible');

  setScrollLock(addHost(), true);
  expect(getBodyOverflow()).toBe('hidden');
});

describe('with several hosts', () => {
  it('should keep the body locked until the last host releases the lock', () => {
    const flyout = addHost();
    const modal = addHost();

    setScrollLock(flyout, true);
    setScrollLock(modal, true);
    setScrollLock(modal, false);
    expect(getBodyOverflow()).toBe('hidden');

    setScrollLock(flyout, false);
    expect(getBodyOverflow()).toBe('visible');
  });

  it('should keep the body locked when the host that locked first releases the lock first', () => {
    const flyout = addHost();
    const modal = addHost();

    setScrollLock(flyout, true);
    setScrollLock(modal, true);
    setScrollLock(flyout, false);
    expect(getBodyOverflow()).toBe('hidden');

    setScrollLock(modal, false);
    expect(getBodyOverflow()).toBe('visible');
  });

  it('should keep the body locked when a host that does not hold the lock releases it', () => {
    const flyout = addHost();
    const modal = addHost();

    setScrollLock(flyout, true);
    setScrollLock(modal, false);
    setScrollLock(modal, false);

    expect(getBodyOverflow()).toBe('hidden');
  });

  it('should count a host that locks more than once only once', () => {
    const flyout = addHost();

    setScrollLock(flyout, true);
    setScrollLock(flyout, true);
    expect(document.adoptedStyleSheets.length).toBe(1);

    setScrollLock(flyout, false);
    expect(getBodyOverflow()).toBe('visible');
  });
});

describe('with a second copy of the module, as loaded by another version', () => {
  it('should keep the body locked until both versions have released their lock', async () => {
    const flyout = addHost();
    const modal = addHost();
    setScrollLock(flyout, true);

    vi.resetModules();
    const { setScrollLock: setScrollLockOfOtherVersion } = await import('./setScrollLock');
    expect(setScrollLockOfOtherVersion).not.toBe(setScrollLock);

    setScrollLockOfOtherVersion(modal, true);
    expect(document.adoptedStyleSheets.length).toBe(2);

    setScrollLockOfOtherVersion(modal, false);
    expect(getBodyOverflow()).toBe('hidden');

    setScrollLockOfOtherVersion(modal, true);
    setScrollLock(flyout, false);
    expect(getBodyOverflow()).toBe('hidden');

    setScrollLockOfOtherVersion(modal, false);
    expect(getBodyOverflow()).toBe('visible');
  });
});

describe('with a host that is not connected', () => {
  it('should not lock the body', () => {
    setScrollLock(document.createElement('div'), true);

    expect(getBodyOverflow()).toBe('visible');
  });

  it('should release the lock of a host that was removed without releasing it', () => {
    const flyout = addHost();
    const modal = addHost();

    setScrollLock(flyout, true);
    setScrollLock(modal, true);
    flyout.remove();
    setScrollLock(modal, false);

    expect(getBodyOverflow()).toBe('visible');
  });
});

describe('without constructed stylesheets, as in jsdom', () => {
  const importWithoutSupport = async (): Promise<typeof setScrollLock> => {
    vi.stubGlobal(
      'CSSStyleSheet',
      class {
        constructor() {
          throw new TypeError('Illegal constructor');
        }
      }
    );
    vi.resetModules();
    return (await import('./setScrollLock')).setScrollLock;
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should lock the body with an inline style until the last host releases the lock', async () => {
    const setScrollLockWithoutSupport = await importWithoutSupport();
    const flyout = addHost();
    const modal = addHost();
    document.body.style.display = 'flex';

    setScrollLockWithoutSupport(flyout, true);
    setScrollLockWithoutSupport(modal, true);
    setScrollLockWithoutSupport(modal, false);
    expect(document.body.getAttribute('style')).toBe('display: flex; overflow: hidden;');
    expect(document.adoptedStyleSheets.length).toBe(0);

    setScrollLockWithoutSupport(flyout, false);
    expect(document.body.getAttribute('style')).toBe('display: flex;');
  });

  it('should not touch the overflow of the body when a host releases a lock that nobody holds', async () => {
    const setScrollLockWithoutSupport = await importWithoutSupport();
    document.body.style.overflow = 'scroll';

    setScrollLockWithoutSupport(addHost(), false);

    expect(document.body.style.overflow).toBe('scroll');
  });
});
