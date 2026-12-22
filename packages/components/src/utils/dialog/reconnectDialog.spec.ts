import { afterEach, expect, it, vi } from 'vitest';
import * as setScrollLockUtils from '../setScrollLock';
import { reconnectDialog } from './reconnectDialog';

const host = document.createElement('div');

const createMockDialog = (open: boolean): HTMLDialogElement => {
  const dialog = document.createElement('dialog');
  // jsdom doesn't implement close, so stub it and keep `open` in sync
  dialog.open = open;
  dialog.close = vi.fn(() => {
    dialog.open = false;
  });
  return dialog;
};

afterEach(() => {
  vi.restoreAllMocks();
});

it('should do nothing when the component has not rendered yet', () => {
  const setScrollLockSpy = vi.spyOn(setScrollLockUtils, 'setScrollLock');
  const show = vi.fn();

  reconnectDialog(host, undefined, true, show);

  expect(setScrollLockSpy).not.toHaveBeenCalled();
  expect(show).not.toHaveBeenCalled();
});

it('should close the dialog the browser left open, then lock the page and show it again when open', () => {
  const setScrollLockSpy = vi.spyOn(setScrollLockUtils, 'setScrollLock').mockImplementation(() => {});
  const dialog = createMockDialog(true);
  const show = vi.fn(() => expect(dialog.open).toBe(false));

  reconnectDialog(host, dialog, true, show);

  expect(dialog.close).toHaveBeenCalledTimes(1);
  expect(setScrollLockSpy).toHaveBeenCalledWith(host, true);
  expect(show).toHaveBeenCalledTimes(1);
});

it('should close the dialog the browser left open, but neither lock the page nor show it when not open', () => {
  const setScrollLockSpy = vi.spyOn(setScrollLockUtils, 'setScrollLock');
  const dialog = createMockDialog(true);
  const show = vi.fn();

  reconnectDialog(host, dialog, false, show);

  expect(dialog.close).toHaveBeenCalledTimes(1);
  expect(setScrollLockSpy).not.toHaveBeenCalled();
  expect(show).not.toHaveBeenCalled();
});

it('should not close a dialog that is not open', () => {
  const dialog = createMockDialog(false);

  reconnectDialog(host, dialog, false, vi.fn());

  expect(dialog.close).not.toHaveBeenCalled();
});
