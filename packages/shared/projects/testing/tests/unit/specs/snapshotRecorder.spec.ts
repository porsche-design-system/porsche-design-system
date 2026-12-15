import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import type { TestInfo } from '@playwright/test';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import {
  recordSnapshotPaths,
  snapshotRecorderFixture,
  snapshotRunIdEnv,
} from '../../../src/playwright/snapshotRecorder';
import { readSnapshotLists, snapshotListFileName, snapshotListsFolder } from '../../../src/snapshotLists';

const localRequire = createRequire(import.meta.url);
const playwrightVersion = (localRequire('@playwright/test/package.json') as { version: string }).version;

const repoRoot = resolve(__dirname, '../../../../../../..');
const listsDir = resolve(repoRoot, snapshotListsFolder);
const fixtureDir = resolve(__dirname, '../fixtures/snapshot-recorder');
// The file name form of the fixture config's folder, as `snapshotListFileName` writes it.
const fixtureSuite = 'packages-shared-projects-testing-tests-unit-fixtures-snapshot-recorder';

describe('recordSnapshotPaths()', () => {
  const resolved = { absoluteSnapshotPath: '/r/a.png', relativeOutputPath: 'a.png' };
  const createFake = () => ({
    _resolveSnapshotPaths: (_kind: string, _name: string, _updateSnapshotIndex: string) => resolved,
  });

  it('records the path a matcher asks for and returns the original result', () => {
    const fake = createFake();
    const recorded: string[] = [];
    recordSnapshotPaths(fake, (path) => recorded.push(path));

    expect(fake._resolveSnapshotPaths('screenshot', 'a.png', 'updateSnapshotIndex')).toBe(resolved);
    expect(recorded).toEqual(['/r/a.png']);
  });

  it('records nothing for a lookup that does not update the snapshot index', () => {
    const fake = createFake();
    const recorded: string[] = [];
    recordSnapshotPaths(fake, (path) => recorded.push(path));

    fake._resolveSnapshotPaths('screenshot', 'a.png', 'dontUpdateSnapshotIndex');
    expect(recorded).toEqual([]);
  });

  it('throws with the Playwright version when the function is missing', () => {
    expect(() => recordSnapshotPaths({}, () => {})).toThrow('_resolveSnapshotPaths');
    expect(() => recordSnapshotPaths({}, () => {})).toThrow(`Playwright ${playwrightVersion}`);
  });
});

describe('snapshotRecorder fixture', () => {
  const fixtureLists = () => readSnapshotLists(listsDir).files.filter(({ suite }) => suite === fixtureSuite);
  const configFile = join(fixtureDir, 'no-matcher', 'playwright.config.ts');
  const earlierList = join(
    listsDir,
    snapshotListFileName({
      suite: relative(repoRoot, dirname(configFile)),
      project: 'chrome',
      shard: 'all',
      runId: '1',
      workerIndex: 0,
    })
  );

  afterEach(() => {
    rmSync(earlierList, { force: true });
    vi.unstubAllEnvs();
  });

  afterAll(() => {
    for (const { fileName } of fixtureLists()) {
      rmSync(join(listsDir, fileName));
    }
    rmSync(join(fixtureDir, 'results'), { recursive: true, force: true });
  });

  it('removes the list of an earlier run when the test records no path', async () => {
    mkdirSync(listsDir, { recursive: true });
    writeFileSync(earlierList, 'x/__screenshots__/a.png\n');
    vi.stubEnv(snapshotRunIdEnv, '2');
    const testInfo = {
      config: { configFile, shard: null },
      project: { name: 'chrome' },
      workerIndex: 0,
      _resolveSnapshotPaths: () => ({ absoluteSnapshotPath: '', relativeOutputPath: '' }),
    };

    await snapshotRecorderFixture({}, async () => {}, testInfo as unknown as TestInfo);
    expect(existsSync(earlierList)).toBe(false);
  });

  it('records the path a real matcher compares against and not a plain snapshotPath() lookup', () => {
    const playwrightCli = join(dirname(localRequire.resolve('@playwright/test/package.json')), 'cli.js');
    // `spawnSync` blocks the event loop, so the test timeout cannot fire while the child runs.
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [playwrightCli, 'test', '-c', join(fixtureDir, 'playwright.fixture.config.ts')],
      { cwd: fixtureDir, encoding: 'utf8', timeout: 50_000 }
    );

    expect(status, stdout + stderr).toBe(0);
    const paths = fixtureLists().flatMap(({ fileName }) =>
      readFileSync(join(listsDir, fileName), 'utf8').split('\n').filter(Boolean)
    );
    expect(paths).toEqual([
      'packages/shared/projects/testing/tests/unit/fixtures/snapshot-recorder/recorder.fixture.ts-snapshots/kept.txt',
    ]);
  }, 60_000);
});
