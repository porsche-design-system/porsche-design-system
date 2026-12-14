// Reports the reference files in one folder that no recorded snapshot list holds, and deletes them with --fix.
// Its rationale is in #4826.
import { readFileSync, rmSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  findOrphans,
  readSnapshotLists,
  snapshotListsFolder,
} from '../packages/shared/projects/testing/src/snapshotLists.ts';

const { values } = parseArgs({
  options: { folder: { type: 'string' }, fix: { type: 'boolean' }, root: { type: 'string' } },
});
const { fix } = values;
// Lists hold normalized paths, so `./a/b` and `a/b/` become `a/b`.
const folder = values.folder && posix.normalize(values.folder).replace(/\/$/, '');
if (!folder) {
  console.error(
    'usage: tsx scripts/check-orphaned-snapshots.ts --folder <repo-relative folder> [--fix] [--root <dir>]'
  );
  process.exit(2);
}

const root = values.root ?? resolve(dirname(fileURLToPath(import.meta.url)), '..');
const listsDir = join(root, snapshotListsFolder);
const { paths, files } = readSnapshotLists(listsDir);
const usedLists = files.filter(({ fileName }) =>
  readFileSync(join(listsDir, fileName), 'utf8')
    .split('\n')
    .some((path) => path.startsWith(`${folder}/`))
);
if (usedLists.length === 0) {
  console.error(`No lists for ${folder}. Run its suites first.`);
  process.exit(1);
}

const orphans = findOrphans(root, folder, paths);
if (orphans.length === 0) {
  console.log(`No orphaned files in ${folder}.`);
} else if (fix) {
  for (const { fileName, pathCount, modified } of usedLists) {
    console.log(`${fileName}  ${pathCount} paths  ${modified.toISOString()}`);
  }
  console.log('Deleted:');
  for (const orphan of orphans) {
    rmSync(join(root, orphan));
    console.log(orphan);
  }
} else {
  console.error(
    [
      `Orphaned files in ${folder}:`,
      ...orphans,
      'Delete them, or run with --fix after a complete local run of every suite that uses this folder.',
    ].join('\n')
  );
  process.exit(1);
}
