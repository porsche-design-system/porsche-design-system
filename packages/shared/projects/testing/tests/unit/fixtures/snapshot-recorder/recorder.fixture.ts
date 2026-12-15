import { test as base, expect } from '@playwright/test';
import { snapshotRecorderFixture } from '../../../../src/playwright/snapshotRecorder';

const test = base.extend<{ snapshotRecorder: void }>({
  snapshotRecorder: [snapshotRecorderFixture, { auto: true }],
});

test('resolves one snapshot through a matcher and one through snapshotPath()', ({}, testInfo) => {
  expect('kept\n').toMatchSnapshot('kept.txt');
  testInfo.snapshotPath('never.txt');
});
