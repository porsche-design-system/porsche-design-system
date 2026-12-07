import { execFileSync } from 'node:child_process';
import { basename } from 'node:path';
import { describe, expect, it } from 'vitest';
import { screenshotFileNamePattern, textSnapshotFileNamePattern } from '../../../src/screenshotName';

const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();

const folders: [string, RegExp][] = [
  ['packages/components-js/tests/vrt/specs/__screenshots__', screenshotFileNamePattern],
  ['packages/components-react/projects/nextjs/tests/vrt/specs/__screenshots__', screenshotFileNamePattern],
  ['packages/examples/projects/pages/tests/vrt/specs/__screenshots__', screenshotFileNamePattern],
  ['packages/storefront/tests/vrt/specs/__screenshots__', screenshotFileNamePattern],
  ['packages/styles/tests/vrt/specs/__screenshots__', screenshotFileNamePattern],
  ['packages/components-js/tests/a11y/specs/a11ytree/__snapshots__', textSnapshotFileNamePattern],
  ['packages/components-js/tests/e2e/specs/default-dom.e2e.ts-snapshots', textSnapshotFileNamePattern],
];

const getTrackedFileNames = (folder: string): string[] =>
  execFileSync('git', ['ls-files', '-z', '--', folder], { cwd: repoRoot, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
    .map((path) => basename(path));

describe('snapshot file names', () => {
  it.each(folders)('should name every tracked file in %s by the convention', (folder, pattern) => {
    const fileNames = getTrackedFileNames(folder);
    expect(fileNames.length).toBeGreaterThan(0);
    expect(fileNames.filter((fileName) => !pattern.test(fileName))).toEqual([]);
  });
});
