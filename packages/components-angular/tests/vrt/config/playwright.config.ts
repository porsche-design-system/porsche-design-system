import { defineConfig, devices } from '@playwright/test';
import { playwrightConfigVRT, vrtSnapshotPathTemplate } from '@porsche-design-system/testing';
import type { TestOptions } from '@porsche-design-system/testing/playwright';

export default defineConfig<TestOptions>({
  ...playwrightConfigVRT,
  snapshotPathTemplate: vrtSnapshotPathTemplate({ baselinesFrom: 'components-js' }),
  projects: [
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
        deviceScaleFactor: 1,
      },
    },
  ],
  webServer: {
    command: 'npm run start-app',
    port: 4200,
  },
});
