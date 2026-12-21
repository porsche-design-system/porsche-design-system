// Shared through the document instead of this module, so that dialogs of several Porsche Design System versions
// on one page know about each other.
// That makes it a contract between every version from this one on, which a later version must not change:
// - the key and the type of its value, a `Set` of the hosts that hold the lock
// - any version may remove a host that is not connected
// - the body is locked exactly while the set is not empty
const scrollLockHoldersKey = Symbol.for('porscheDesignSystem.scrollLockHolders');

const getScrollLockHolders = (): Set<HTMLElement> => {
  const doc = document as Document & { [scrollLockHoldersKey]?: Set<HTMLElement> };
  doc[scrollLockHoldersKey] ??= new Set();
  return doc[scrollLockHoldersKey];
};

export const setScrollLock = (host: HTMLElement, isOpen: boolean): void => {
  const holders = getScrollLockHolders();
  const hadHolders = holders.size > 0;

  if (isOpen) {
    holders.add(host);
  } else {
    holders.delete(host);
  }
  // Stencil can render a component after it was disconnected, which would keep the lock forever.
  for (const holder of holders) {
    if (!holder.isConnected) {
      holders.delete(holder);
    }
  }

  // This doesn't work reliably in iOS Safari with collapsed address bar where body is still scrollable
  // there are libraries like `body-scroll-lock` and `body-scroll-lock-upgrade` which advertise to handle it, but they
  // rely on event manipulation and also don't work reliable
  // https://github.com/willmcpo/body-scroll-lock/blob/master/src/bodyScrollLock.js
  // https://github.com/rick-liruixin/body-scroll-lock-upgrade/blob/develop/src/body-scroll-lock.ts
  // Since solutions where the html and body nodes are manipulated can cause all kinds of other problems, we keep this simple solution for now
  if (holders.size > 0) {
    document.body.style.overflow = 'hidden';
  } else if (hadHolders) {
    document.body.style.overflow = '';
  }
};
