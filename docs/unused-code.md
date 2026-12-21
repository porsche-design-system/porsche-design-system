# Unused code

[knip](https://knip.dev) checks the repo for files that nothing uses, for unused or undeclared dependencies, for imports
that resolve to nothing, and for exports that nothing imports. It runs in two passes, the way type checking does in
[`typecheck.md`](./typecheck.md). Both passes read the one root [`knip.config.ts`](../knip.config.ts). This document
explains what each pass leaves out, where it runs, and what to do when it fails. It names no counts, because they change
with every workspace.

## Two passes

**Pass one runs before any build.** `npm run lint:unused` runs knip with `KNIP_PRE_BUILD=1`, and the config then adds
the restrictions in `preBuildOnly`. It does not report unresolved imports, because some imports point at generated
files. It ignores the four `dist/*-wrapper` workspaces, whose manifests `preinstall` fabricates from the wrapper
projects. It reads the Vite configs that import built packages as plain entry files instead of loading them, because
they fail to load before the build. It gives the same result on a fresh clone and on a built tree.

CI runs pass one in the `Lint` job after `npm run lint`, with an `npm run preinstall` step in between. On a
`node_modules` cache hit the install action skips `npm ci`, and with it `preinstall`, so the four wrapper manifests are
missing. Without them knip reports every import of `@porsche-design-system/components-js` as an unlisted dependency, and
the dependencies that only the wrappers' peer dependencies account for as unused.

**Pass two runs after the whole build.** `npm run lint:unused:built` runs knip with the full config. It adds what pass
one leaves out: unresolved imports, the four published wrapper workspaces, and the Vite configs, loaded as configs. CI
runs it in the `Development` job after `npm run build:storefront`, the last build step. Locally it needs a full
`npm run build` first.

## What is checked

`ENABLED_ISSUE_TYPES` in `knip.config.ts` lists the issue types, and knip reports no others:

- **Unused files.** A file that no entry file reaches through imports.
- **Unused dependencies and devDependencies.** A declaration in a `package.json` that no file of its workspace imports
  or runs.
- **Referenced optional peerDependencies.** An optional peer dependency that the workspace's own code imports.
- **Unlisted dependencies and binaries.** A package that a file imports, or a binary that a script calls, which neither
  the workspace's `package.json` nor any ancestor up to the root declares.
- **Unresolved imports.** An import that resolves to no file. Only pass two reports these.
- **Unused exports and exported types.** An `export` that no other file imports. knip does not report the exports of an
  entry file.
- **Unused enum members and duplicate exports.** An enum member that nothing reads, and one value exported under two
  names.

Entry files come from knip's plugins, which read the tools' configs and the `package.json` scripts, and from the `entry`
lists in `knip.config.ts`. A workspace that sets its own `entry` loses knip's two default patterns, `index` and
`src/index` with their `cli` and `main` variants. The config lists a default again only in the workspaces where it
matches a file, as `ROOT_ENTRY` or `SRC_ENTRY`. A new `index.ts` or `src/index.ts` in a workspace whose `entry` lacks
that pattern is reported as unused until the pattern is added there.

knip reads CSS only through its Tailwind plugin, which turns on only in a workspace whose own `package.json` declares a
Tailwind package. Some workspaces take Tailwind from the root, as
[`dependencies.md`](./dependencies.md#where-a-dependency-is-declared) describes, so `compilers.css` in the config reads
the `@import` lines of every `.css` file in every workspace.

## When a pass fails

Every finding is resolved in one of three ways.

1. **Delete it.** A file nothing imports, or a declaration nothing uses, goes. An unused export that its own file still
   uses loses only the `export` keyword. One that nothing uses at all goes with its declaration and with whatever only
   that declaration used. Run knip again afterwards, because the deletion can leave a new unused import, file or
   dependency behind.
2. **Declare it.** An unlisted dependency or binary is declared where
   [`dependencies.md`, "Where a dependency is declared"](./dependencies.md#where-a-dependency-is-declared) says.
3. **Tell knip why it is used.** A file that something loads by path, such as a config a CLI reads by its file name or a
   file a build script copies, goes into its workspace's `entry`. A dependency or binary that knip cannot see being used
   goes into `ignoreDependencies` or `ignoreBinaries` of its workspace. A file that has to stay although nothing uses it
   goes into `ignoreIssues`. So does an export that only generated, git-ignored code imports, such as the wrappers a
   generator writes into a `src/lib` folder, because knip skips git-ignored files. When a generated, git-ignored file
   re-exports a set of source files into a published bundle, such as the `*-utils.ts` files that `src/utils-entry.ts` in
   `packages/components` re-exports, those source files go into `entry` with a pattern that matches them. The pattern
   can cover fewer files than the generator reads. `src/styles-entry.ts` re-exports everything only from the styles
   files under `src/components/common`, so only those are an entry. Each entry and exception names one file, one pattern
   or one dependency, and a comment above it gives the reason.

A new workspace needs no config while knip's defaults and plugins find its entry files. Add it to `workspaces` in the
config only when it needs an entry or an exception.

## Published folders stay byte-identical

The four wrapper `dist` folders are the published npm packages, as [`public-api.md`](./public-api.md) explains. A
cleanup that knip asks for must not change a file in them. Before deleting a file or a dependency, search the four
folders for its exact name, check 2 in
[`public-api.md`, "How to check whether something is public"](./public-api.md#how-to-check-whether-something-is-public).
When removing it would change a published file, keep it and add an exception with that reason. The two deprecated
`fontShared.ts` files and the pass-two exceptions in `dist/angular-wrapper` and `dist/components-wrapper` are kept this
way.

An unused export needs a stronger check than the name search, because removing the `export` keyword can change built
code even when the name appears nowhere in the published folders. The Stencil build of `packages/components`, for
example, writes the value of an exported constant into the code that uses it, and keeps a local constant as a reference.
The change can also come out of another package's build, because some packages build from a sibling's source, such as
`packages/component-meta`, which reads `packages/components/src`. So the check compares the published folders
themselves. Run the full build as `CI=true npm run build`, keep a copy of the four `dist/*-wrapper` folders, remove the
export, run the full build again the same way, and compare the four folders file by file. `CI=true` turns off the
Angular build cache, because a warm cache can reorder one type bundle and make two builds of the same code differ. When
a file differs, put the `export` back and add an `ignoreIssues` exception for the issue type knip reported, `exports` or
`types`, with the reason "changes a published file". The `carousel-styles.ts`, `drilldown-styles.ts`,
`segmented-control-item-styles.ts` and `form-styles.ts` of `packages/components`, `checkbox-styles.ts` of the AG Grid
project and `plugin.ts` of the Vue wrapper are kept this way.

## Configuration hints

knip prints a "Configuration hints" list after its findings. A hint never fails a run. It points at config that no
longer fits the tree, such as a manifest that names a missing file, or an `ignoreDependencies` entry knip no longer
needs. The config keeps that list short, so a new hint stands out. Act on a hint when you see one.

## Why `--fix` is not used

`knip --fix` rewrites the code and manifests behind every finding across the repo in one step. In a trial on this repo
it removed `export` from the `public-api.ts` of three wrappers and made knip report dependencies as unlisted that were
not before. Every fix is made by hand, so each one can be checked against the published folders.

```bash
npm run lint:unused         # pass one, any tree
npm run lint:unused:built   # pass two, after npm run build
```
