import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';

// Run by snapshotRecorder.spec.ts in a nested Playwright process. The output folder is git-ignored.
export default defineConfig({
  testDir: __dirname,
  testMatch: 'recorder.fixture.ts',
  globalSetup: resolve(__dirname, '../../../../src/playwright/snapshotRecorder.ts'),
  snapshotPathTemplate: '{testDir}/{testFilePath}-snapshots/{arg}{ext}',
  outputDir: 'results',
});
