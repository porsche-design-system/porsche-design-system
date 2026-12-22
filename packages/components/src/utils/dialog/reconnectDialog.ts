import { setScrollLock } from '../setScrollLock';

// A component that is connected again, e.g. because a framework has moved it within the DOM, does not render. What it
// gave up when it was disconnected has to be taken again here: the scroll lock and the place in the `#top-layer`.
export const reconnectDialog = (
  host: HTMLElement,
  dialog: HTMLDialogElement | undefined,
  isOpen: boolean,
  show: () => void
): void => {
  if (!dialog) {
    return; // connected for the first time, the component has not rendered yet
  }
  // The browser takes a removed dialog out of the `#top-layer` but leaves `open` on it. It would be shown as a
  // non-modal dialog, and since `showModal()` throws for an open dialog it would never become modal again.
  if (dialog.open) {
    dialog.close();
  }
  if (isOpen) {
    setScrollLock(host, true);
    show();
  }
};
