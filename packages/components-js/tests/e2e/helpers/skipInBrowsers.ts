import type { PlaywrightWorkerOptions } from '@playwright/test';
import { test } from '@porsche-design-system/testing/playwright';

const insertSkipper = (browserNames: PlaywrightWorkerOptions['browserName'][]) =>
  test.skip(({ browserName }) => browserNames.includes(browserName));

export const skipInBrowsers = (browserNames: PlaywrightWorkerOptions['browserName'][], testFunction?: () => void) =>
  !testFunction
    ? insertSkipper(browserNames)
    : test.describe(`skip in ${browserNames.join(', ')}`, () => {
        insertSkipper(browserNames);
        testFunction();
      });
