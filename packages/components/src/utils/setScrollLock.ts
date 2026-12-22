// The dialogs of this version that hold the lock. Another version on the page keeps its own set and adopts its own
// stylesheet: the page is locked as long as the stylesheet of any version is adopted, so nothing has to be shared.
const scrollLockHolders = new Set<HTMLElement>();

// `null` where constructed stylesheets are not available, e.g. in jsdom
let scrollLockSheet: CSSStyleSheet | null | undefined;

const getScrollLockSheet = (): CSSStyleSheet | null => {
  if (scrollLockSheet === undefined) {
    try {
      scrollLockSheet = new CSSStyleSheet();
      // `!important` for a page that sets `overflow` on the body in its own inline style
      scrollLockSheet.replaceSync('body{overflow:hidden!important}');
      if (!Array.isArray(document.adoptedStyleSheets)) {
        scrollLockSheet = null;
      }
    } catch {
      scrollLockSheet = null;
    }
  }
  return scrollLockSheet;
};

export const setScrollLock = (host: HTMLElement, isOpen: boolean): void => {
  const wasLocked = scrollLockHolders.size > 0;

  if (isOpen) {
    scrollLockHolders.add(host);
  } else {
    scrollLockHolders.delete(host);
  }
  // Stencil can render a component after it was disconnected, which would keep the lock forever.
  for (const holder of scrollLockHolders) {
    if (!holder.isConnected) {
      scrollLockHolders.delete(holder);
    }
  }
  const isLocked = scrollLockHolders.size > 0;

  // This doesn't work reliably in iOS Safari with collapsed address bar where body is still scrollable
  // there are libraries like `body-scroll-lock` and `body-scroll-lock-upgrade` which advertise to handle it, but they
  // rely on event manipulation and also don't work reliable
  // https://github.com/willmcpo/body-scroll-lock/blob/master/src/bodyScrollLock.js
  // https://github.com/rick-liruixin/body-scroll-lock-upgrade/blob/develop/src/body-scroll-lock.ts
  // Since solutions where the html and body nodes are manipulated can cause all kinds of other problems, we keep this simple solution for now
  const sheet = getScrollLockSheet();
  if (sheet) {
    // Assigned instead of mutated, and looked up on every call: another script may have replaced the list.
    const isAdopted = document.adoptedStyleSheets.includes(sheet);
    if (isLocked && !isAdopted) {
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    } else if (!isLocked && isAdopted) {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((adoptedSheet) => adoptedSheet !== sheet);
    }
  } else if (isLocked) {
    document.body.style.overflow = 'hidden';
  } else if (wasLocked) {
    document.body.style.overflow = '';
  }
};
