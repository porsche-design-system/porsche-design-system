import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  appendSnapshotPath,
  findOrphans,
  readSnapshotLists,
  removeEarlierSnapshotLists,
  type SnapshotListKey,
  snapshotListFileName,
} from '../../../src/snapshotLists';

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return { ...actual, rmSync: vi.fn(actual.rmSync) };
});

const key: SnapshotListKey = {
  suite: 'packages/a/tests/e2e',
  project: 'chrome',
  shard: 'all',
  runId: '2',
  workerIndex: 0,
};

let dir: string;

const writeFiles = (paths: string[]): void => {
  for (const path of paths) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), '');
  }
};

describe('snapshotLists', () => {
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'snapshot-lists-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  describe('snapshotListFileName()', () => {
    it('joins the parts and replaces every character outside the allowed set', () => {
      expect(
        snapshotListFileName({
          suite: 'packages/a/tests/vrt/config',
          project: 'Mobile Safari',
          shard: '2-6',
          runId: '17',
          workerIndex: 3,
        })
      ).toBe('packages-a-tests-vrt-config__Mobile-Safari__2-6__17__w3.txt');
    });
  });

  describe('appendSnapshotPath()', () => {
    it('records a path appended twice once', () => {
      const listsDir = join(dir, 'lists');
      removeEarlierSnapshotLists(listsDir, key);
      appendSnapshotPath(listsDir, key, 'x/__screenshots__/a.png');
      appendSnapshotPath(listsDir, key, 'x/__screenshots__/a.png');
      const { paths, files } = readSnapshotLists(listsDir);
      expect(paths.size).toBe(1);
      expect(files).toMatchObject([
        {
          fileName: snapshotListFileName(key),
          suite: 'packages-a-tests-e2e',
          project: 'chrome',
          shard: 'all',
          pathCount: 1,
        },
      ]);
    });
  });

  describe('removeEarlierSnapshotLists()', () => {
    it('removes the lists of another run with the same suite, project and shard', () => {
      const listsDir = join(dir, 'lists');
      const staleRun = snapshotListFileName({ ...key, runId: '1', workerIndex: 1 });
      const otherProject = snapshotListFileName({ ...key, project: 'safari', runId: '1' });
      mkdirSync(listsDir);
      for (const fileName of [staleRun, otherProject]) {
        writeFileSync(join(listsDir, fileName), 'x/__screenshots__/b.png\n');
      }
      removeEarlierSnapshotLists(listsDir, key);
      expect(existsSync(join(listsDir, staleRun))).toBe(false);
      expect(existsSync(join(listsDir, otherProject))).toBe(true);
    });

    it.each<[string, string, boolean]>([
      ['all', 'all', false],
      ['all', '1-2', false],
      ['2-3', 'all', false],
      ['2-3', '2-3', false],
      ['2-3', '1-6', false],
      ['2-3', '1-3', true],
    ])('a run with shard %s keeps the list of an earlier run with shard %s: %s', (shard, earlierShard, kept) => {
      const listsDir = join(dir, 'lists');
      const earlierList = snapshotListFileName({ ...key, shard: earlierShard, runId: '1' });
      mkdirSync(listsDir);
      writeFileSync(join(listsDir, earlierList), 'x/__screenshots__/b.png\n');
      removeEarlierSnapshotLists(listsDir, { ...key, shard });
      expect(existsSync(join(listsDir, earlierList))).toBe(kept);
    });

    it('does not throw when a stale list is already gone', () => {
      const listsDir = join(dir, 'lists');
      mkdirSync(listsDir);
      writeFileSync(join(listsDir, snapshotListFileName({ ...key, runId: '1' })), '');
      vi.mocked(rmSync).mockImplementationOnce(() => {
        throw Object.assign(new Error('ENOENT: no such file or directory'), { code: 'ENOENT' });
      });
      expect(() => removeEarlierSnapshotLists(listsDir, key)).not.toThrow();
    });
  });

  describe('readSnapshotLists()', () => {
    it('returns empty results for a missing folder', () => {
      const { paths, files } = readSnapshotLists(join(dir, 'missing'));
      expect(paths.size).toBe(0);
      expect(files).toEqual([]);
    });
  });

  describe('findOrphans()', () => {
    it('returns the unused files of a snapshot folder', () => {
      writeFiles(['x/__screenshots__/a.png', 'x/__screenshots__/b.png']);
      expect(findOrphans(dir, 'x/__screenshots__', new Set(['x/__screenshots__/b.png']))).toEqual([
        'x/__screenshots__/a.png',
      ]);
    });

    it('counts only files inside a -snapshots folder of another folder', () => {
      writeFiles(['x/specs/d.e2e.ts-snapshots/a.txt', 'x/specs/d.e2e.ts']);
      expect(findOrphans(dir, 'x/specs', new Set())).toEqual(['x/specs/d.e2e.ts-snapshots/a.txt']);
    });

    it('counts the files of a -snapshots folder given as the folder', () => {
      writeFiles(['x/specs/d.e2e.ts-snapshots/a.txt']);
      expect(findOrphans(dir, 'x/specs/d.e2e.ts-snapshots', new Set())).toEqual(['x/specs/d.e2e.ts-snapshots/a.txt']);
    });

    it('ignores files that are not reference files', () => {
      writeFiles(['x/__snapshots__/kept.json', 'x/__snapshots__/README.md']);
      expect(findOrphans(dir, 'x/__snapshots__', new Set())).toEqual([]);
    });
  });
});
