import { afterEach, describe, expect, it, vi } from 'vitest';
import { setScrollLock } from './setScrollLock';

const addHost = (): HTMLElement => {
  const host = document.createElement('div');
  document.body.append(host);
  return host;
};

afterEach(() => {
  // the holders are kept on the document, a host that is not connected any more no longer holds the lock
  document.body.innerHTML = '';
  setScrollLock(document.createElement('div'), false);
  document.body.removeAttribute('style');
});

it('should add correct body styles on Desktop Safari for parameter isOpen: true', () => {
  vi.spyOn(window, 'navigator', 'get').mockImplementation(
    () =>
      ({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
      }) as any
  );
  setScrollLock(addHost(), true);

  expect(document.body.style.overflow).toBe('hidden');
});

it('should add correct body styles on Desktop Chrome for parameter isOpen: true', () => {
  vi.spyOn(window, 'navigator', 'get').mockImplementation(
    () =>
      ({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
      }) as any
  );
  setScrollLock(addHost(), true);

  expect(document.body.style.overflow).toBe('hidden');
});

it('should add correct body styles on Desktop Firefox for parameter isOpen: true', () => {
  vi.spyOn(window, 'navigator', 'get').mockImplementation(
    () =>
      ({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:109.0) Gecko/20100101 Firefox/114.0',
      }) as any
  );
  setScrollLock(addHost(), true);

  expect(document.body.style.overflow).toBe('hidden');
});

it('should only remove previously added body styles on Desktop Safari for parameter isOpen: false', () => {
  vi.spyOn(window, 'navigator', 'get').mockImplementation(
    () =>
      ({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
      }) as any
  );

  document.body.style.display = 'flex';
  document.body.style.top = '0px';
  const host = addHost();
  setScrollLock(host, true);
  setScrollLock(host, false);

  expect(document.body.style.overflow).toBe('');
  expect(document.body.getAttribute('style')).toBe('display: flex; top: 0px;');
});

describe('with several hosts', () => {
  it('should keep the body locked until the last host releases the lock', () => {
    const flyout = addHost();
    const modal = addHost();

    setScrollLock(flyout, true);
    setScrollLock(modal, true);
    setScrollLock(modal, false);
    expect(document.body.style.overflow).toBe('hidden');

    setScrollLock(flyout, false);
    expect(document.body.style.overflow).toBe('');
  });

  it('should keep the body locked when the host that locked first releases the lock first', () => {
    const flyout = addHost();
    const modal = addHost();

    setScrollLock(flyout, true);
    setScrollLock(modal, true);
    setScrollLock(flyout, false);
    expect(document.body.style.overflow).toBe('hidden');

    setScrollLock(modal, false);
    expect(document.body.style.overflow).toBe('');
  });

  it('should keep the body locked when a host that does not hold the lock releases it', () => {
    const flyout = addHost();
    const modal = addHost();

    setScrollLock(flyout, true);
    setScrollLock(modal, false);
    setScrollLock(modal, false);

    expect(document.body.style.overflow).toBe('hidden');
  });

  it('should count a host that locks more than once only once', () => {
    const flyout = addHost();

    setScrollLock(flyout, true);
    setScrollLock(flyout, true);
    setScrollLock(flyout, false);

    expect(document.body.style.overflow).toBe('');
  });

  it('should share the lock with a second copy of the module, as loaded by another version', async () => {
    const flyout = addHost();
    const modal = addHost();
    setScrollLock(flyout, true);

    vi.resetModules();
    const { setScrollLock: setScrollLockOfOtherVersion } = await import('./setScrollLock');
    expect(setScrollLockOfOtherVersion).not.toBe(setScrollLock);

    setScrollLockOfOtherVersion(modal, true);
    setScrollLockOfOtherVersion(modal, false);
    expect(document.body.style.overflow).toBe('hidden');

    setScrollLock(flyout, false);
    expect(document.body.style.overflow).toBe('');
  });
});

describe('with a host that is not connected', () => {
  it('should not lock the body', () => {
    setScrollLock(document.createElement('div'), true);

    expect(document.body.style.overflow).toBe('');
  });

  it('should release the lock of a host that was removed without releasing it', () => {
    const flyout = addHost();
    const modal = addHost();

    setScrollLock(flyout, true);
    setScrollLock(modal, true);
    flyout.remove();
    setScrollLock(modal, false);

    expect(document.body.style.overflow).toBe('');
  });
});

it('should not touch the overflow of the body when a host releases a lock that nobody holds', () => {
  document.body.style.overflow = 'scroll';
  setScrollLock(addHost(), false);

  expect(document.body.style.overflow).toBe('scroll');
});
