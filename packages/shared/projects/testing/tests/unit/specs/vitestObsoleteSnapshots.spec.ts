import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const fixtureDir = resolve(__dirname, '../fixtures/obsolete-snapshots');
// The fixture config imports workspace packages, which Node cannot resolve from the OS temp dir. `tmp/` is git-ignored.
const tmpRoot = resolve(__dirname, '../fixtures/tmp');
const vitestBin = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs');
const pluginMessage = 'Obsolete snapshots found. Run with -u to remove them.';
// Concurrent runs of this spec share `tmpRoot`, so each run removes only the copies it made.
const tmpDirs: string[] = [];

// Runs a fresh copy of the fixture in a nested Vitest process, because a local run rewrites the `.snap` file.
const runFixture = (
  args: string[],
  { ci = false, withObsoleteKey = true }: { ci?: boolean; withObsoleteKey?: boolean } = {}
): { status: number | null; output: string } => {
  mkdirSync(tmpRoot, { recursive: true });
  const dir = mkdtempSync(join(tmpRoot, 'obsolete-snapshots-'));
  tmpDirs.push(dir);
  cpSync(fixtureDir, dir, { recursive: true });
  if (!withObsoleteKey) {
    const snapFile = join(dir, '__snapshots__/obsolete.fixture.ts.snap');
    writeFileSync(snapFile, readFileSync(snapFile, 'utf8').replace('exports[`gone 1`] = `"gone value"`;\n\n', ''));
  }
  const parentEnv = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => key !== 'CI' && key !== 'UPDATE_SNAPSHOT' && !key.startsWith('VITEST')
    )
  );
  // Vitest reads `UPDATE_SNAPSHOT` before its CI check. That check also matches provider variables such as
  // `GITHUB_ACTIONS`, so removing `CI` alone does not make a run local on a CI runner.
  const modeEnv = ci ? { CI: 'true' } : { UPDATE_SNAPSHOT: 'new' };
  // `spawnSync` blocks the event loop, so the test timeout cannot fire while the child runs.
  const { status, error, stdout, stderr } = spawnSync(
    process.execPath,
    [vitestBin, 'run', '--config', 'vitest.fixture.config.ts', ...args],
    { cwd: dir, env: { ...parentEnv, ...modeEnv }, encoding: 'utf8', timeout: 50_000 }
  );
  const output = stdout + stderr;
  expect(error?.message, output).toBeUndefined();
  return { status, output };
};

describe('pds-obsolete-snapshots', () => {
  afterAll(() => {
    for (const dir of tmpDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails a local run on an obsolete snapshot and names its key', () => {
    const { status, output } = runFixture([]);
    expect(status).not.toBe(0);
    expect(output).toContain(pluginMessage);
    expect(output).toContain('gone 1');
  }, 60_000);

  it('fails a local run when a reporter is passed on the command line', () => {
    const { status, output } = runFixture(['--reporter=default']);
    expect(status).not.toBe(0);
    expect(output).toContain(pluginMessage);
  }, 60_000);

  it("keeps Vitest's reporter when a reporter is passed on the command line", () => {
    expect(runFixture(['--reporter=default']).output).toContain('Test Files');
  }, 60_000);

  it('passes a run that removes the obsolete snapshot', () => {
    expect(runFixture(['-u']).status).toBe(0);
  }, 60_000);

  it('leaves a CI run to Vitest', () => {
    const { status, output } = runFixture([], { ci: true });
    expect(status).not.toBe(0);
    expect(output).not.toContain(pluginMessage);
  }, 60_000);

  it('passes a run without obsolete snapshots', () => {
    expect(runFixture([], { withObsoleteKey: false }).status).toBe(0);
  }, 60_000);
});
