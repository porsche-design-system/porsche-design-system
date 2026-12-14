import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type SnapshotListKey, snapshotListFileName, snapshotListsFolder } from '../../../src/snapshotLists';

const repoRoot = resolve(__dirname, '../../../../../../..');
const script = join(repoRoot, 'scripts/check-orphaned-snapshots.ts');
const tsxCli = join(dirname(createRequire(import.meta.url).resolve('tsx/package.json')), 'dist/cli.mjs');
const folder = 'x/__screenshots__';
const key: SnapshotListKey = { suite: 'x', project: 'chrome', shard: 'all', runId: '1', workerIndex: 0 };
const usedList = snapshotListFileName(key);
const otherList = snapshotListFileName({ ...key, suite: 'y' });

let root: string;

const writeFile = (path: string, content = ''): void => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
};

const run = (args: string[]): { status: number | null; output: string } => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [tsxCli, script, '--root', root, ...args], {
    encoding: 'utf8',
  });
  return { status, output: stdout + stderr };
};

describe('check-orphaned-snapshots', () => {
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'check-orphaned-snapshots-'));
    writeFile(`${folder}/used.png`);
    writeFile(`${snapshotListsFolder}/${otherList}`, 'y/__screenshots__/other.png\n');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('prints the usage and exits with 2 without --folder', () => {
    const { status, output } = run([]);
    expect(status).toBe(2);
    expect(output).toContain('usage: tsx scripts/check-orphaned-snapshots.ts --folder <repo-relative folder>');
  });

  it('fails when no list holds a path under the folder', () => {
    const { status, output } = run(['--folder', folder]);
    expect(status).toBe(1);
    expect(output.trim()).toBe(`No lists for ${folder}. Run its suites first.`);
  });

  it('lists the orphans and keeps them without --fix', () => {
    writeFile(`${snapshotListsFolder}/${usedList}`, `${folder}/used.png\n`);
    writeFile(`${folder}/orphan.png`);
    const { status, output } = run(['--folder', folder]);
    expect(status).toBe(1);
    expect(output.trim()).toBe(
      [
        `Orphaned files in ${folder}:`,
        `${folder}/orphan.png`,
        'Delete them, or run with --fix after a complete local run of every suite that uses this folder.',
      ].join('\n')
    );
    expect(existsSync(join(root, folder, 'orphan.png'))).toBe(true);
  });

  it('names the lists it used and deletes the orphans with --fix', () => {
    writeFile(`${snapshotListsFolder}/${usedList}`, `${folder}/used.png\n`);
    writeFile(`${folder}/orphan.png`);
    const { status, output } = run(['--folder', folder, '--fix']);
    expect(status).toBe(0);
    expect(existsSync(join(root, folder, 'orphan.png'))).toBe(false);
    expect(existsSync(join(root, folder, 'used.png'))).toBe(true);
    const lines = output.trim().split('\n');
    const listLine = lines.findIndex((line) => line.includes(usedList));
    const deletedLine = lines.indexOf('Deleted:');
    expect(listLine).toBeGreaterThan(-1);
    expect(listLine).toBeLessThan(deletedLine);
    expect(lines[listLine]).toContain('1 path');
    expect(lines.slice(deletedLine + 1)).toEqual([`${folder}/orphan.png`]);
    expect(output).not.toContain(otherList);
  });

  it('reports no orphans and exits with 0', () => {
    writeFile(`${snapshotListsFolder}/${usedList}`, `${folder}/used.png\n`);
    const { status, output } = run(['--folder', folder]);
    expect(status).toBe(0);
    expect(output.trim()).toBe(`No orphaned files in ${folder}.`);
  });

  it.each([`./${folder}`, `${folder}/`])('reads --folder %s as the same folder', (spelling) => {
    writeFile(`${snapshotListsFolder}/${usedList}`, `${folder}/used.png\n`);
    const { status, output } = run(['--folder', spelling]);
    expect(status).toBe(0);
    expect(output.trim()).toBe(`No orphaned files in ${folder}.`);
  });
});
