import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();

// These hold toMatchFileSnapshot files, named after the file they snapshot instead of a spec.
const excludedFolders = [
  'packages/storefront/tests/unit/specs/__snapshots__/markdown/',
  'packages/components/projects/figma-code-connect/tests/unit/specs/__snapshots__/',
];

const getTrackedSnapFiles = (root: string): string[] =>
  execFileSync('git', ['ls-files', '-z', '--', '**/__snapshots__/*.snap'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter((path) => path && !excludedFolders.some((folder) => path.startsWith(folder)));

// Vitest never reports a snap file whose spec was deleted or renamed, because it only opens snaps of specs that run.
const getSnapFilesWithoutSpec = (root: string): string[] =>
  getTrackedSnapFiles(root).filter((path) => !existsSync(join(root, dirname(dirname(path)), basename(path, '.snap'))));

describe('snapshot spec files', () => {
  it('should find the spec of every tracked snap file', () => {
    expect(getTrackedSnapFiles(repoRoot).length).toBeGreaterThan(0);
    expect(getSnapFilesWithoutSpec(repoRoot)).toEqual([]);
  });

  it('should report a snap file whose spec is missing', () => {
    const root = mkdtempSync(join(tmpdir(), 'snapshot-spec-files-'));
    try {
      mkdirSync(join(root, 'specs/__snapshots__'), { recursive: true });
      for (const path of [
        'specs/a.spec.ts',
        'specs/__snapshots__/a.spec.ts.snap',
        'specs/__snapshots__/b.spec.ts.snap',
      ]) {
        writeFileSync(join(root, path), '');
      }
      execFileSync('git', ['init', '-q'], { cwd: root });
      execFileSync('git', ['add', '.'], { cwd: root });
      expect(getTrackedSnapFiles(root)).toEqual([
        'specs/__snapshots__/a.spec.ts.snap',
        'specs/__snapshots__/b.spec.ts.snap',
      ]);
      expect(getSnapFilesWithoutSpec(root)).toEqual(['specs/__snapshots__/b.spec.ts.snap']);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
