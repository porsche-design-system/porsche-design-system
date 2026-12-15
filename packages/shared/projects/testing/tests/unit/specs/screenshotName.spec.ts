import { describe, expect, it } from 'vitest';
import {
  type ScreenshotNameParts,
  screenshotFileNamePattern,
  screenshotName,
  textSnapshotFileNamePattern,
} from '../../../src/screenshotName';

const cases: [ScreenshotNameParts, string][] = [
  [{ subject: 'button', viewport: 1000 }, 'button--1000.png'],
  [{ subject: 'button', viewport: 1000, mode: 'hcm' }, 'button--1000-hcm.png'],
  [{ subject: 'button', viewport: 1000, state: 'hover' }, 'button--1000-hover.png'],
  [{ subject: 'button', viewport: 1000, state: 'focus' }, 'button--1000-focus.png'],
  [{ subject: 'button', viewport: 1000, scheme: 'light' }, 'button--1000-light.png'],
  [{ subject: 'button', viewport: 1000, scheme: 'dark' }, 'button--1000-dark.png'],
  [{ subject: 'button', viewport: 1000, direction: 'rtl' }, 'button--1000-rtl.png'],
  [{ subject: 'button', viewport: 1000, fontScale: 'fs200' }, 'button--1000-fs200.png'],
  [
    {
      fontScale: 'fs200',
      direction: 'rtl',
      scheme: 'dark',
      state: 'hover',
      mode: 'hcm',
      viewport: 1000,
      subject: 'button',
    },
    'button--1000-hcm-hover-dark-rtl-fs200.png',
  ],
  [{ subject: 'patterns-header-overlay', viewport: 'mobile' }, 'patterns-header-overlay--mobile.png'],
  [
    { subject: 'patterns-feedback-dialog-dialog-open', viewport: 'desktop', mode: 'hcm', scheme: 'light' },
    'patterns-feedback-dialog-dialog-open--desktop-hcm-light.png',
  ],
  [{ subject: 'flyout-1', viewport: 1000 }, 'flyout-1--1000.png'],
];

describe('screenshotName()', () => {
  it.each(cases)('should name %o as %s', (parts, name) => {
    expect(screenshotName(parts)).toEqual([name]);
  });

  it.each(['', 'Button', 'flyout--1', '-button', 'button-'])('should throw for the subject "%s"', (subject) => {
    expect(() => screenshotName({ subject, viewport: 1000 })).toThrow(`Invalid screenshot subject "${subject}"`);
  });
});

describe('screenshotFileNamePattern', () => {
  it.each(
    cases.flatMap(([parts]) => {
      const [name] = screenshotName(parts);
      const base = name.replace(/\.png$/, '');
      return [`${base}--chrome.png`, `${base}--safari.png`];
    })
  )('should accept %s', (fileName) => {
    expect(fileName).toMatch(screenshotFileNamePattern);
  });

  it.each([
    'styles--1000-theme-dark--chrome.png',
    'button--dark--chrome.png',
    'button--1000-dark-chrome.png',
    'button-1000-dark-chrome.png',
    'button--1000-dark-hover--chrome.png',
    'button--1000--firefox.png',
  ])('should reject %s', (fileName) => {
    expect(fileName).not.toMatch(screenshotFileNamePattern);
  });
});

describe('textSnapshotFileNamePattern', () => {
  it.each(['button-0.aria.yml', 'flyout-1-0.aria.yml', 'button.txt', 'pin-code.txt'])(
    'should accept %s',
    (fileName) => {
      expect(fileName).toMatch(textSnapshotFileNamePattern);
    }
  );

  it.each(['p-button-0.aria.yml', 'p-button.txt', 'button.aria.yml', 'Button.txt'])('should reject %s', (fileName) => {
    expect(fileName).not.toMatch(textSnapshotFileNamePattern);
  });
});
