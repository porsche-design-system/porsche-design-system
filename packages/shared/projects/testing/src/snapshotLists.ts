import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

export const snapshotListsFolder = 'snapshot-lists';

export type SnapshotListKey = {
  /** Repo-relative folder of the Playwright config, forward slashes. */
  suite: string;
  project: string;
  /** `'2-6'` for shard 2 of 6, `'all'` without sharding. */
  shard: string;
  runId: string;
  workerIndex: number;
};

export type SnapshotLists = {
  /** Every path any list holds, forward slashes. */
  paths: Set<string>;
  files: { fileName: string; suite: string; project: string; shard: string; pathCount: number; modified: Date }[];
};

const sanitize = (part: string): string => part.replace(/[^A-Za-z0-9.-]/g, '-');

const toPosix = (path: string): string => path.split(sep).join('/');

// Sanitizing turns every `_` into `-`, so `__` only ever separates parts.
const parseFileName = (fileName: string): { suite: string; project: string; shard: string; runId: string } => {
  const [suite, project, shard, runId] = fileName.split('__');
  return { suite, project, shard, runId };
};

const listFileNames = (listsDir: string): string[] =>
  readdirSync(listsDir)
    .filter((fileName) => fileName.endsWith('.txt'))
    .sort();

/** `<suite>__<project>__<shard>__<runId>__w<workerIndex>.txt`. Every character outside `[A-Za-z0-9.-]` in a part becomes `-`. */
export const snapshotListFileName = ({ suite, project, shard, runId, workerIndex }: SnapshotListKey): string =>
  `${[suite, project, shard, runId].map(sanitize).join('__')}__w${workerIndex}.txt`;

const preparedLists = new Set<string>();

/** `'6'` for `'2-6'`, `'all'` for `'all'`. */
const shardTotal = (shard: string): string => shard.slice(shard.indexOf('-') + 1);

/**
 * On the first call per process and list it creates the folder and removes the files there that share suite and
 * project, have another runId, and have the same shard or another shard total. Another total is another shard layout.
 */
export const removeEarlierSnapshotLists = (listsDir: string, key: SnapshotListKey): void => {
  const list = parseFileName(snapshotListFileName(key));
  const preparedList = join(listsDir, `${list.suite}__${list.project}__${list.shard}__${list.runId}`);
  if (!preparedLists.has(preparedList)) {
    mkdirSync(listsDir, { recursive: true });
    for (const otherFileName of listFileNames(listsDir)) {
      const other = parseFileName(otherFileName);
      if (
        other.suite === list.suite &&
        other.project === list.project &&
        (other.shard === list.shard || shardTotal(other.shard) !== shardTotal(list.shard)) &&
        other.runId !== list.runId
      ) {
        try {
          rmSync(join(listsDir, otherFileName));
        } catch (error) {
          // Every worker of a new run removes the same earlier lists, so another worker can remove one first.
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
            throw error;
          }
        }
      }
    }
    preparedLists.add(preparedList);
  }
};

/** Appends one repo-relative path as a line. Call `removeEarlierSnapshotLists` first, which creates the folder. */
export const appendSnapshotPath = (listsDir: string, key: SnapshotListKey, repoRelativePath: string): void => {
  appendFileSync(join(listsDir, snapshotListFileName(key)), `${toPosix(repoRelativePath)}\n`);
};

/** A missing folder gives empty results. */
export const readSnapshotLists = (listsDir: string): SnapshotLists => {
  const paths = new Set<string>();
  if (!existsSync(listsDir)) {
    return { paths, files: [] };
  }
  const files = listFileNames(listsDir).map((fileName) => {
    const filePath = join(listsDir, fileName);
    const filePaths = new Set(readFileSync(filePath, 'utf8').split('\n').filter(Boolean));
    for (const path of filePaths) {
      paths.add(path);
    }
    const { suite, project, shard } = parseFileName(fileName);
    return { fileName, suite, project, shard, pathCount: filePaths.size, modified: statSync(filePath).mtime };
  });
  return { paths, files };
};

/**
 * Reference files (`*.png`, `*.txt`, `*.aria.yml`) under `folder` that are not in `usedPaths`, sorted, repo-relative.
 * When `folder` does not end in `__screenshots__`, `__snapshots__` or `-snapshots`, only files inside a `*-snapshots`
 * folder count.
 */
export const findOrphans = (repoRoot: string, folder: string, usedPaths: Set<string>): string[] => {
  const folderPath = join(repoRoot, folder);
  const folderName = basename(folderPath);
  const isSnapshotFolder =
    ['__screenshots__', '__snapshots__'].includes(folderName) || folderName.endsWith('-snapshots');
  return readdirSync(folderPath, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(?:png|txt|aria\.yml)$/.test(entry.name))
    .filter(
      (entry) =>
        isSnapshotFolder ||
        relative(folderPath, entry.parentPath)
          .split(sep)
          .some((segment) => segment.endsWith('-snapshots'))
    )
    .map((entry) => toPosix(relative(repoRoot, join(entry.parentPath, entry.name))))
    .filter((path) => !usedPaths.has(path))
    .sort();
};
