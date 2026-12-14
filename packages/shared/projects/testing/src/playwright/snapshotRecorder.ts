import { createRequire } from 'node:module';
import { dirname, relative, resolve, sep } from 'node:path';
import type { TestInfo } from '@playwright/test';
import { assertDefined } from '../assertDefined';
import {
  appendSnapshotPath,
  removeEarlierSnapshotLists,
  type SnapshotListKey,
  snapshotListsFolder,
} from '../snapshotLists';

export const snapshotRunIdEnv = 'PDS_SNAPSHOT_RUN_ID';

const repoRoot = resolve(__dirname, '../../../../../..');

type ResolveSnapshotPaths = (...args: unknown[]) => { absoluteSnapshotPath: string; relativeOutputPath: string };

/** Playwright global setup. Sets `process.env[snapshotRunIdEnv]` to the current time in ms, which workers inherit. */
export default function setSnapshotRunId(): void {
  process.env[snapshotRunIdEnv] = String(Date.now());
}

/**
 * Replaces `_resolveSnapshotPaths` on the test object with a function that calls the original and passes
 * `absoluteSnapshotPath` to `record` when the third argument is `'updateSnapshotIndex'`. Throws when the function is
 * missing, naming the installed Playwright version.
 */
export const recordSnapshotPaths = (testInfo: object, record: (absolutePath: string) => void): void => {
  const target = testInfo as { _resolveSnapshotPaths?: ResolveSnapshotPaths };
  const original = target._resolveSnapshotPaths;
  if (typeof original !== 'function') {
    const { version } = createRequire(__filename)('@playwright/test/package.json') as { version: string };
    throw new Error(
      `testInfo._resolveSnapshotPaths is not a function in Playwright ${version}, so no snapshot path can be recorded. See "Orphaned snapshots" in packages/shared/projects/testing/AGENTS.md.`
    );
  }
  target._resolveSnapshotPaths = (...args) => {
    const paths = original.apply(testInfo, args);
    // A matcher asks with `updateSnapshotIndex` for the file it compares against. `testInfo.snapshotPath()` does not.
    if (args[2] === 'updateSnapshotIndex') {
      record(paths.absoluteSnapshotPath);
    }
    return paths;
  };
};

/** The automatic `snapshotRecorder` fixture. Appends every path a matcher resolves to a list in `snapshot-lists/`. */
export const snapshotRecorderFixture = async (
  {},
  use: (value: void) => Promise<void>,
  testInfo: TestInfo
): Promise<void> => {
  const runId = process.env[snapshotRunIdEnv];
  if (!runId) {
    throw new Error(`${snapshotRunIdEnv} is not set. A Playwright config replaced the shared globalSetup.`);
  }
  const { configFile, shard } = testInfo.config;
  assertDefined(configFile);
  const key: SnapshotListKey = {
    suite: relative(repoRoot, dirname(configFile)).split(sep).join('/'),
    project: testInfo.project.name,
    shard: shard ? `${shard.current}-${shard.total}` : 'all',
    runId,
    workerIndex: testInfo.workerIndex,
  };
  const listsDir = resolve(repoRoot, snapshotListsFolder);
  // Before the test runs, so a run whose tests record no path still replaces the earlier lists.
  removeEarlierSnapshotLists(listsDir, key);
  recordSnapshotPaths(testInfo, (absolutePath) => appendSnapshotPath(listsDir, key, relative(repoRoot, absolutePath)));
  await use();
};
