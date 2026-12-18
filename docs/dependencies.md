# Dependencies

> **AI cloud agents**: For the recurring automated update task, follow the deterministic runbook in
> [`docs/runbooks/dependency-updates-agent.md`](runbooks/dependency-updates-agent.md). The sections below provide the
> full rationale.

## Dependency updates

Every week, we update our NPM packages. Updates are driven by [`syncpack`](#syncpack-helper-scripts) via the root
scripts — do **not** edit versions in each `package.json` by hand, as syncpack keeps the version ranges consistent
across all workspaces.

1. Switch to the **project root directory** and make sure you pulled the latest version.
2. Run `npm run npm:outdated` to see which dependencies have newer versions available (held-back deps are excluded
   automatically, see [Held-back dependencies](#held-back-dependencies)).
3. Run `npm run npm:update` to interactively pick and apply updates. syncpack writes the new ranges into every
   `package.json` across the workspaces in one go. Don't upgrade too many dependencies at once — keep related upgrades
   grouped (e.g. if React types can be upgraded, also check whether React itself can be upgraded).
4. Run `npm install` to update `package-lock.json`, then execute the automated tests to make sure the application still
   works.
5. Once everything is updated, delete `package-lock.json` and recreate it by running `npm install` again, so the
   transitive dependencies of our dependencies are refreshed too.
6. Run `npm run npm:verify-lock` to make sure the regenerated lockfile still records **all** platform-specific native
   bindings — see
   [Platform-specific native bindings in the lockfile](#platform-specific-native-bindings-in-the-lockfile).

Some dependencies (Playwright, Stencil, internal packages) are intentionally excluded from this flow and updated
manually — see [Held-back dependencies](#held-back-dependencies). Angular **versions** go through this normal syncpack
flow; only Angular's framework **migrations** are applied separately — see
[Updating Angular (versions vs. migrations)](#updating-angular-versions-vs-migrations).

Releases younger than **7 days** are deliberately invisible to this flow — see
[Release-age cooldown](#release-age-cooldown-supply-chain-protection). A version that does not show up in
`npm run npm:outdated` today will show up next week.

### Syncpack helper scripts

[`syncpack`](https://syncpack.dev) is pinned as a root `devDependency` (do **not** rely on an unpinned `npx syncpack`,
as its CLI changed across major versions). Its behavior is configured centrally in
[`.syncpackrc.json`](../.syncpackrc.json) (JSON with `$schema` for editor validation, matching our `biome.json`
convention). The following root scripts help keep dependency versions consistent across the workspaces:

| Script                    | Purpose                                                                         |
| ------------------------- | ------------------------------------------------------------------------------- |
| `npm run npm:lint`        | Lint `prod` + `dev` dependency versions for mismatches across workspaces.       |
| `npm run npm:lint:fix`    | Fix mismatched versions so all workspaces use the same version.                 |
| `npm run npm:list`        | List every dependency and its version usage across workspaces.                  |
| `npm run npm:format`      | Check that each `package.json` is formatted (field order, sorting).             |
| `npm run npm:format:fix`  | Apply `package.json` formatting.                                                |
| `npm run npm:outdated`    | Check the npm registry for newer versions (excludes held-back deps, see below). |
| `npm run npm:update`      | Interactively pick updates to apply (excludes held-back deps, see below).       |
| `npm run npm:verify-lock` | Verify `package-lock.json` records all platform-specific native bindings.       |

The intentionally held-back dependencies listed under [Held-back dependencies](#held-back-dependencies) are excluded
from automated update checks via an `isIgnored` [`updateGroups`](https://syncpack.dev/update-groups/ignored/) entry in
`.syncpackrc.json`; that entry, not this page, is the list. The `npm:outdated` and `npm:update` scripts additionally
pass `--dependencies '!@porsche-design-system/**'` so the unpublished internal workspace packages are not even looked up
against the npm registry (which would otherwise emit `Failed to fetch` warnings). When you add a new held-back
dependency, also add it to the `updateGroups` entry in `.syncpackrc.json` and to the ignore list in
`.github/dependabot.yml`.

### StackBlitz starter templates (npm workspace members)

The four StackBlitz starter templates under
`packages/storefront/projects/stackblitz/src/{vanilla-js,angular,react,vue}/package.json` are **npm workspace members**
(listed in the root [`package.json`](../package.json) `workspaces` array). `.syncpackrc.json` therefore no longer needs
an explicit `source` array — `syncpack` scans the npm `workspaces` by default, so it keeps the starters' shared tooling
(`vite`, `tailwindcss`, `react`, `vue`, …) in lockstep with the rest of the monorepo automatically.

Even though each starter pins the **published** `@porsche-design-system/components-*` version (e.g. `4.2.0-rc.5`),
`npm install` works as a workspace member because the local wrapper packages (`packages/components-*/dist/*-wrapper`)
carry that **same** release version, so npm satisfies the pin by symlinking to the local workspace. Off the monorepo (on
StackBlitz), the identical pin resolves the published package from the registry instead. The pin stays in sync with the
release version via the release process (see `docs/release.md`), and `@porsche-design-system/**` is shielded from
automated bumps by the held-back `updateGroups` entry in `.syncpackrc.json`, alongside the other patterns listed there.

When you add or remove a workspace, update only the `workspaces` array in the root `package.json` — there is no separate
syncpack `source` list to keep in sync anymore.

### Dependabot (security-only for npm)

Routine npm **version** updates are handled by `syncpack` (above) and, for the recurring automated task, by the AI agent
runbook ([`docs/runbooks/dependency-updates-agent.md`](runbooks/dependency-updates-agent.md)) — **not** by Dependabot.
The npm entry in `.github/dependabot.yml` sets `open-pull-requests-limit: 0`, which disables Dependabot version-update
PRs while still allowing **security** PRs (grouped via `applies-to: security-updates`). The `ignore` list there keeps
the held-back deps out of those security PRs too, so they are never auto-bumped. GitHub Actions are still updated by
Dependabot on a monthly schedule.

### GitHub Actions (pinned to commit SHAs)

Every external action in `.github/workflows/` and `.github/actions/` is pinned to a full commit SHA, with the release
tag as a trailing comment:

```yaml
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
```

A tag such as `@v7` can be moved to any commit by whoever controls the action's repository, as happened to
`tj-actions/changed-files` in March 2025; a SHA cannot. Our workflows hold the npm publish token and AWS credentials, so
an unpinned action is a direct path to both. Dependabot understands this format and bumps the SHA and the comment
together. Local actions (`./.github/actions/*`) are part of this repository and need no pin.

When you add an action, resolve the tag to its commit (for annotated tags, dereference the tag object) and respect the
[release-age cooldown](#release-age-cooldown-supply-chain-protection):

```bash
gh api repos/<owner>/<repo>/git/ref/tags/<tag> --jq '.object'   # type "tag" → gh api repos/<owner>/<repo>/git/tags/<sha> --jq '.object.sha'
```

The one exception is an agentic workflow's `.github/workflows/*.lock.yml`. `gh aw compile` generates it from the `.md`
file next to it and writes the pins itself, so Dependabot skips these files (`exclude-paths` in
`.github/dependabot.yml`). To update their pins, install a compiler release that has passed the cooldown, pinned to its
version, and compile again. `gh extension upgrade aw` would take the latest release, and `--force` does not re-pin an
installed extension, so remove it first:

```bash
gh extension remove aw
gh extension install github/gh-aw --pin vX.Y.Z && gh aw compile
```

## Release-age cooldown (supply-chain protection)

The npm worm campaigns of autumn 2025 ("Shai-Hulud" and its successors) all followed the same pattern: a stolen
maintainer token, a malicious version pushed to the registry, and every `npm install` in the next few hours pulled it
in. Such versions are typically unpublished or remediated by the registry/maintainer **within one to three days**.
Simply not installing brand-new releases removes most of that exposure without any extra tooling, scanner or service.

We therefore enforce a **7-day cooldown** on every path through which a new version can enter this repository:

| Path                                | Setting                                                                            | Unit               |
| ----------------------------------- | ---------------------------------------------------------------------------------- | ------------------ |
| Manual `npm install` / `npm update` | [`.npmrc`](../.npmrc) → `min-release-age=7`                                        | days               |
| Dependabot PRs                      | [`.github/dependabot.yml`](../.github/dependabot.yml) → `cooldown.default-days: 7` | days               |
| `syncpack` (`npm run npm:update`)   | [`.syncpackrc.json`](../.syncpackrc.json) → `minimumReleaseAge: 10080`             | minutes (= 7 days) |

All three must be set: **Dependabot and syncpack do not read `.npmrc`**, and `.npmrc` does not influence how the other
two pick a target version. Mind the differing units.

Why seven days and not one: one day is inside the typical one-to-three-day takedown window, so it would still catch a
fresh compromise. At our weekly update rhythm a seven-day delay costs nothing — the release we skip today is the release
we take next week.

### What is _not_ affected

- **`npm ci`** resolves exclusively from `package-lock.json` and never consults registry metadata for version selection,
  so CI, Docker and container builds are completely unchanged. (Verified: `npm ci --dry-run` produces an identical tree
  with and without the flag.)
- **Internal `@porsche-design-system/*` packages** resolve to the local workspaces (including the StackBlitz starters'
  published pins, see [StackBlitz starter templates](#stackblitz-starter-templates-npm-workspace-members)), so a fresh
  release is never blocked by the cooldown.
- **Security updates.** Dependabot's `cooldown` deliberately applies to _version_ updates only, never to security
  updates — a fix for a known advisory must not be delayed. Since npm version updates are disabled anyway (see
  [Dependabot](#dependabot-security-only-for-npm)), the npm `cooldown` entry is a safety net that takes effect the
  moment version updates are re-enabled; the `github-actions` entry is where it is active today.

### Requirements and escape hatch

`min-release-age` requires **npm >= 11.10.0** (we pin npm via the root `package.json` `volta` field; older npm versions
just ignore the unknown key with a warning). It is mutually exclusive with `--before`.

When you genuinely need a release that is younger than the cooldown — a hotfix for an advisory, or a package whose very
first version was published a few days ago — override it per invocation instead of editing `.npmrc`:

```bash
npm install some-package --min-release-age=0
```

Note this down in the PR description, so the exception is a conscious, reviewable decision.

## Strict peer dependency resolution

`npm install` runs with **strict** peer dependency resolution (npm 7+ default). We intentionally do **not** use
`--legacy-peer-deps` or `--force`, and these are not enabled in `.npmrc`.

When a third-party package declares a peer dependency range that conflicts with the versions we pin, resolve it
explicitly via the `overrides` field in the root `package.json` instead of disabling peer-dependency checks globally.

Current overrides:

- `madge > typescript` is pinned to our root `typescript` version (`$typescript`). `madge` declares an optional peer on
  `typescript@^5.4.4`, which conflicts with our newer TypeScript. The override is safe because `madge` only uses
  TypeScript optionally for analyzing TS sources.
- `playwright-core` is pinned to the exact `@playwright/test` version (currently `1.65.1`). `@axe-core/playwright`
  declares a wide peer (`playwright-core >= 1.0.0`), so on a clean lockfile regeneration npm auto-installs the
  **latest** `playwright-core` at the root while the held-back `playwright` nests its own matching copy. The resulting
  two copies of the Playwright type definitions break the type check of `new AxeBuilder({ page })` in
  `packages/shared/projects/testing/src/axe.ts`, which `shared`'s `build` runs. Bump this pin together with
  [`@playwright/test`](#held-back-dependencies).

**Security overrides** force vulnerable transitive dependencies up to their first patched release (see
[Remediation policy](#remediation-policy)). There are currently **none**: every previous entry (`@tootallnate/once`,
`brace-expansion@1`/`@2`, `braces`, `ejs`, `follow-redirects`, `js-cookie`, `koa`, `lodash`, `mdast-util-to-hast`,
`micromatch`, `minimatch@3`/`@5`/`@9`/`@10`, `qs`, `tmp`, `js-beautify > glob`, `next > postcss`) became obsolete once
the upstream tree started resolving to patched versions on its own, and pinning them to an older patch actually
**froze** transitive dependencies below their fixed release. Re-validate this on every dependency-update round (see
[`docs/runbooks/dependency-updates-agent.md`](runbooks/dependency-updates-agent.md) → _Re-validate the existing
overrides_).

When a security override is genuinely needed again, note that for libraries whose newer majors are not API-compatible
with older consumers (`minimatch`, `brace-expansion`), per-major version-selector keys (e.g. `"minimatch@3": "3.1.4"`)
keep each major on its own backported patch — `minimatch@10`/`brace-expansion@5` export non-callable objects, so a
blanket override would break `^3.x`/`^1.x` consumers (e.g. `glob@7`) that call the default export directly. Overrides
that would collide with a different major required elsewhere must be scoped to a single parent (e.g.
`"js-beautify": { "glob": "^10.5.0" }`).

## Auditing dependencies (`npm audit`)

Use `npm run npm:audit` (plain `npm audit`) to review advisories. **Do not run `npm audit fix` /
`npm audit fix --force`** on this monorepo. `npm audit fix` does not understand our workspace setup and will try to
"repair" a transitive advisory by **downgrading a hoisted dev tool** to an old version, which then violates our pinned
tooling and aborts with `ERESOLVE` under [strict peer resolution](#strict-peer-dependency-resolution).

### Why `npm audit fix` aborts with `ERESOLVE`

The private workspace sub-projects (e.g. `packages/assets/projects/*`) share one version of their dev tooling. The 8
asset projects and `packages/storefront/projects/stackblitz` do not declare the rollup plugins of their shared factory
(`@rollup/plugin-typescript`, `rollup-plugin-dts`) and take them from the root [`package.json`](../package.json). The
tools their own scripts run (`rollup`, `tsx`, `typescript`, `change-case`, …) are declared as `devDependencies` in each
project, with one range that `syncpack` keeps consistent. These declarations predate the rule in
[Where a dependency is declared](#where-a-dependency-is-declared) and stay where they are. npm hoists each of them to
the root `node_modules`, so every workspace uses that single version.

`npm audit fix` does not understand this hoisting contract. When it finds a transitive advisory whose only "fix" is to
**downgrade a hoisted build tool**, it picks an old version that pulls in an incompatible `typescript` peer, and the
conflict surfaces as an `ERESOLVE` against the workspace tree.

> **Historical example:** before the build tooling was consolidated onto rollup, the private libs used `tsup`. The
> `esbuild` advisory had no fixed version reachable from `tsup@8.5.1` (it caps `esbuild` at `^0.27.0`), so
> `npm audit fix` proposed downgrading `tsup` to `6.5.0`, which pulls `typescript@^4.1.0` and collided with the root
> `typescript`. Migrating the `--dts` libs to `rollup` + `rollup-plugin-dts` removed `tsup` (and that downgrade path)
> entirely.

**The single hoisted version is not the bug** — pinning a different version per workspace would only hide the conflict,
break the single-version hoisting contract, and allow duplicate tool versions across workspaces. Keep one version.

### Remediation policy

- For a **genuinely fixable** advisory, add a pinned [`overrides`](#strict-peer-dependency-resolution) entry in the root
  `package.json` (same pattern as `madge > typescript`) and run `npm install`.
- For an advisory in a **held-back** dependency (Stencil, Playwright — see
  [Held-back dependencies](#held-back-dependencies)), wait for the upstream-sanctioned upgrade path.
- Never reach for `--legacy-peer-deps` or `--force`.
- After adding/changing overrides, delete `package-lock.json` and `node_modules` and re-run `npm install`
  ([Dependency updates](#dependency-updates) step 5). A plain `npm install` only re-resolves changed nodes, so stale
  transitive entries keep their old (vulnerable) versions and the override appears to have no effect.

### Known unfixable advisory: `html-minifier`

`html-minifier@4` (used only by the build-time partials generator in
[`packages/components-js/projects/partials`](../packages/components-js/projects/partials)) has an unpatched ReDoS
advisory with **no fixed release**. It was replaced with the maintained drop-in fork
[`html-minifier-terser`](https://www.npmjs.com/package/html-minifier-terser), whose `minify()` is async — the partial
generators and `minifyHTML()` were made `async` accordingly. Output is byte-for-byte identical, so the generated
`partials.tsx` is unchanged.

### Accepted advisories (dev-only build tooling)

The remaining advisories all originate from **dev-only** tooling and are not reachable from shipped package output:

- `minimatch@10` ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)) and `glob@13`
  ([GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)) — pulled by `@figma/code-connect` (via
  `ts-morph`) and `js-beautify` (via `@vue/test-utils`). The fixes exist only in the next majors (`minimatch@11`,
  `glob@14`), which a per-major override cannot select without crossing a major (see
  [Strict peer dependency resolution](#strict-peer-dependency-resolution)). Both need attacker-controlled glob patterns
  or an `AbortSignal` traversal budget; our tooling only globs fixed patterns from the repository.

## Build tooling for `--dts` libraries

The private workspace libraries that ship `index.js`/`index.mjs` plus bundled `.d.ts`/`.d.mts` (the
`packages/assets/projects/*` manifests and the storefront `stackblitz` helper) are bundled with **rollup**, the same
bundler used everywhere else in the monorepo, via the shared factory
[`packages/assets/projects/rollup.config.base.mjs`](../packages/assets/projects/rollup.config.base.mjs). It uses
`@rollup/plugin-typescript` for the JS bundles and `rollup-plugin-dts` for the bundled declaration (the same library
`tsup --dts` used internally). Each project's `build:lib` runs `rollup -c` against a tiny `rollup.config.mjs` that calls
the factory. This replaced the previous `tsup` setup, removing `tsup` (and its vulnerable transitive `esbuild`) from the
dependency tree.

## Platform-specific native bindings in the lockfile

Many build tools ship their native binary as a set of platform-specific packages declared as `optionalDependencies`
(e.g. `oxc-parser` → `@oxc-parser/binding-linux-x64-gnu`, `esbuild` → `@esbuild/darwin-arm64`, `sharp`, `lmdb`,
`@tailwindcss/oxide`, `@rolldown/binding-*`, `@next/swc-*`). A **complete** lockfile records **all** of them; npm then
installs only the one matching the current platform and skips the rest.

npm has a long-standing bug ([npm/cli#4828](https://github.com/npm/cli/issues/4828)): during an **incremental**
`npm install` (i.e. one that updates an existing `package-lock.json`) it persists only the binding matching the current
platform — typically `*-darwin-arm64` on our machines — and prunes the other platforms. The pruned entries are also
written **without** `resolved`/`integrity`, which is the easiest way to spot the problem.

The failure mode is nasty because it is **silent at install time**: `npm ci` on Linux CI does not error on a missing
_optional_ dependency, so the build only fails much later, e.g.

```text
✘ [ERROR] Cannot find native binding. npm has a bug related to optional dependencies … [plugin angular-compiler]
```

(seen for `oxc-parser`, pulled in by `@angular/build`, in the Angular e2e job).

### Rules

- **Never** patch this in CI by installing the missing binding ad hoc (`npm i --no-save @scope/binding-linux-x64-gnu`).
  That defeats `npm ci` reproducibility, installs an unpinned package without integrity check, and only fixes the one
  platform/job that happens to be patched.
- **Always** regenerate the lockfile from scratch instead — a clean resolve records the full set again:

  ```bash
  rm -f package-lock.json && npm run npm:remove && npm install
  npm run npm:verify-lock
  ```

  Removing only the **root** `node_modules` is **not** enough. npm reconciles against the `node_modules` directories of
  every workspace too, so a leftover `packages/*/node_modules` keeps the pruned bindings pruned and
  `npm run npm:verify-lock` still fails. `npm run npm:remove` deletes **all** of them, which is what makes the resolve
  truly clean. This was observed with `@rolldown/binding-*` (pulled in via `@angular/build`), where
  `rm -rf package-lock.json node_modules && npm install` still reported an incomplete lockfile and the full clean fixed
  it without any `optionalDependencies` workaround.

- `npm run npm:verify-lock` ([`scripts/verify-lockfile.ts`](../scripts/verify-lockfile.ts)) fails when a package's
  platform bindings are only **partially** present, or when a binding is recorded without `resolved`/`integrity`. It
  runs in CI in the `Lint` job of [`build.yml`](../.github/workflows/build.yml).
- Only if a clean regeneration still prunes them, declare the bindings explicitly as `optionalDependencies` in the
  workspace that needs them — the approach already used for `next`, see
  [Explicit `@next/swc-*` optional dependencies (storefront)](#explicit-nextswc--optional-dependencies-storefront).

## Explicit `@next/swc-*` optional dependencies (storefront)

The storefront's [`package.json`](../packages/storefront/package.json) declares all eight `@next/swc-*` platform
binaries as `optionalDependencies` (pinned to the same range as `next`). **Do not remove them.** The same block is
declared in every workspace that runs `next build`
([`packages/components-react/projects/nextjs`](../packages/components-react/projects/nextjs/package.json)), so each one
is self-sufficient.

`next` lists these native SWC binaries as its own `optionalDependencies`, but npm only persists the binary matching the
current platform (e.g. `@next/swc-darwin-arm64`) into `package-lock.json` and prunes the other seven. On `next build`,
Next.js detects the "missing" platforms, tries to patch the lockfile, and fails with
`Found lockfile missing swc dependencies, patching...` → `Failed to get registry from "yarn"` (it mis-detects the
package manager when yarn is not installed).

Declaring the binaries explicitly forces npm to record all eight entries in `package-lock.json` with their `resolved`
and `integrity` fields, so the lockfile stays complete even after the regenerate step
([Dependency updates](#dependency-updates) step 5: delete `package-lock.json` and run `npm install`). On any given
machine npm still installs only the matching binary; the rest are recorded but skipped.

> **Verify the range manually after every `next` bump.** `syncpack` treats `@next/swc-*` as eight independent packages —
> it does **not** couple them to `next`, so they silently drift out of sync if they are not selected in the same
> `npm run npm:update` round (this happened when `next` moved to `^16.3.0` while the binaries stayed on `^16.2.9`). A
> stale range still resolves, but it may install SWC binaries/types from a different minor than `next`. Always bump the
> eight entries in **both** workspaces to the same range as `next`.

## Where a dependency is declared

A dependency that is added or moved is declared in the root [`package.json`](../package.json) when more than one
workspace uses it, and in that workspace's `package.json` when only one does. Declarations that already exist in a
workspace stay where they are. npm hoists a package to the root `node_modules` from either place, unless a version
conflict keeps it nested under a workspace. Two kinds always stay in their own `package.json`, because their consumers
see only that file: the runtime dependencies of a published package, and the dependencies of the
[StackBlitz starter templates](#stackblitz-starter-templates-npm-workspace-members) and of
`packages/examples/projects/pages`. The latter's `lib/generateProject.ts` copies the versions of its own `package.json`
into every generated "Open in StackBlitz" project and throws when one is missing.

Three of the declarations knip flagged break the rule on purpose:

- `vue-tsc` is declared in `packages/components-vue` and `packages/storefront/projects/stackblitz`, not in the root.
  `@angular/build` pulls in `rolldown-plugin-dts`, whose optional peer accepts only `vue-tsc` `~3.2.0 || ~3.3.0`. A root
  `vue-tsc` 3.4 is visible to it, and `npm ls vue-tsc` then fails with `ELSPROBLEMS`.
- `karma` is declared in the root as well as in `packages/components-angular`, so that npm hoists it (248bfd3a4d,
  "hoisting of karma").
- `@vanilla-extract/rollup-plugin` is declared in the root as well as in `packages/styles/projects/vanilla-extract`
  (7936880dfd, "move vanilla-extract dependency to root").

`npm run lint:unused` (knip) fails on a declaration that nothing uses, so `karma` and `@vanilla-extract/rollup-plugin`,
and every other declaration that knip cannot see being used, carry an exception with its reason in
[`knip.config.ts`](../knip.config.ts).

## Nested project workspaces never get a `node_modules` directory

npm never reifies into `packages/*/projects/**/node_modules` in this monorepo — only the root and the top-level
`packages/*` workspaces ever receive one. When npm's hoisting picks such a nested path for a dependency, it still writes
a complete entry into `package-lock.json`, but the package is **never installed**. `npm install` and `npm ci` both exit
successfully and report no problem; the dependency only surfaces as `UNMET DEPENDENCY` in `npm ls` and as a
module-not-found error during a build.

This bit `@vitejs/plugin-react`, which is declared by the StackBlitz React starter
([`src/react/package.json`](../packages/storefront/projects/stackblitz/src/react/package.json)). An unrelated shift in
the tree moved it from `packages/storefront/node_modules` down to
`packages/storefront/projects/stackblitz/node_modules`, and `npm run build` then failed the starter's `vite.config.ts`
typecheck with `Cannot find module '@vitejs/plugin-react'`.

**Fix**: declare the dependency in the enclosing **top-level** workspace as well — here
[`packages/storefront`](../packages/storefront/package.json), which is the workspace whose build runs that typecheck.
That pulls the placement back up into a directory npm actually creates. Do **not** remove such a declaration because it
looks redundant; verify with `npm ls <package>` after a clean install first.

```bash
npm ls @vitejs/plugin-react   # must not print "UNMET DEPENDENCY"
```

## Watch for peer ranges that widen into a new major

npm auto-installs missing peer dependencies and picks the **highest** version satisfying the range. A dependency that
merely widens a peer range can therefore drag an unrelated major into the tree, even when `syncpack` was told to skip
that major.

`karma-jasmine-html-reporter@2.3.0` widened its `jasmine-core` peer from `^4 || ^5 || ^6` to `^4 || ^5 || ^6 || ^7`. npm
then resolved `jasmine-core` to `7.0.2` at the root, which broke the jasmine patch of zone.js, loaded by the Angular
karma suite at the time, and failed the suite with:

```text
TypeError: Cannot assign to read only property 'describe' of object '[object Object]'
```

`jasmine-core` is therefore declared explicitly in
[`packages/components-angular`](../packages/components-angular/package.json), matching `@types/jasmine` and the Angular
starter template. It is on `~7.0.2` now, because the Angular app no longer loads zone.js (it bootstraps with
`provideZonelessChangeDetection()`). **Do not remove it** — without it a widened peer range picks the jasmine major
silently on the next update round. Bump it only together with `@types/jasmine` and after confirming the Angular karma
suite passes with that jasmine major.

## `preact` is declared in the root `package.json`

The patterns and templates ([`packages/examples/projects/pages`](../packages/examples/projects/pages/package.json))
render their pages with `preact-render-to-string`, which must use the **same** `preact` instance as the pages. With two
instances it renders nothing — no error, just an empty string.

`react-instantsearch` in the storefront pulls in `instantsearch.js`, which still depends on `preact@^10`. Without the
root declaration npm hoists that `preact@10` to the root, places `preact-render-to-string` there too, and nests the
examples' `preact@11` below `packages/examples/projects/pages`. The renderer then resolves the other copy.

`preact` is therefore declared in the root `package.json` as well, with the same range as in
`packages/examples/projects/pages`. That keeps `preact@11` at the root, next to the renderer, and nests
`instantsearch.js`'s own `preact@10` below it. **Do not remove it** while `instantsearch.js` depends on `preact@^10`.
After an update, verify:

```bash
npm ls preact   # preact-render-to-string and @porsche-design-system/examples-pages must share the root preact
```

## Held-back dependencies

These dependencies are intentionally excluded from the automated `syncpack` / `npm run npm:update` flow. They are also
listed in Dependabot's `ignore` list so they stay out of Dependabot's **security** PRs (npm version updates are already
off — see [Dependabot (security-only for npm)](#dependabot-security-only-for-npm)). The exclusion is configured in two
places that must be kept in sync when adding a new entry:

- the `isIgnored` `updateGroups` entry in [`.syncpackrc.json`](../.syncpackrc.json), and
- the `ignore` list in `.github/dependabot.yml`.

### Why they are held back

- `@porsche-design-system/*` – internal workspace packages, versioned via the release process.
- `@playwright/test` – pinned to keep browser binaries and committed VRT snapshots in sync; upgrade deliberately.
- `playwright-core` – pinned via the root `overrides` to the **exact** `@playwright/test` version (see
  [Strict peer dependency resolution](#strict-peer-dependency-resolution)). `syncpack` scans `overrides` too, so without
  this entry every update round would offer to bump it independently and reintroduce duplicated Playwright type
  definitions. Bump it **only together with** `@playwright/test`.
- `devtools-protocol` – its types must match the protocol types that the pinned `@playwright/test` ships for its
  Chromium. `packages/components-js/tests/vrt/helpers/cdp-helper.ts` passes the nodes a Playwright `CDPSession` returns
  to functions typed with `devtools-protocol`, so a release that is ahead of that Chromium fails the type check of the
  tests (it dropped the pseudo type `overscroll-backdrop`, which Playwright 1.65.1 still reports).
- `@stencil/core` – pinned because a `patch-package` patch (`patches/@stencil+core+5.0.0-rc.21.patch`) targets this
  exact version. Bumping it breaks `patch-package` on `postinstall`. Its packages `@stencil/cli`, `@stencil/dev-server`
  and `@stencil/mock-doc` are dependencies of `@stencil/core` with the same exact version, so they follow it.
- `@axe-core/playwright` – pinned to `~4.13.0` (and with it `axe-core`). `axe-core` 4.14 evaluates semi-transparent
  colors and reports `contrast-medium` text on `surface` (4.38:1) on nearly every storefront page, plus a dark-scheme
  finding in the `table` fixture of `components-js`. Fixing them needs a design decision, tracked in
  [#4859](https://github.com/porsche-design-system/porsche-design-system/issues/4859).
- `@figma/code-connect` – pinned and upgraded by hand, so someone checks the Figma Code Connect templates with the new
  version.

### How to update them

**`@playwright/test`** — bump the exact pin deliberately, then update the Docker image tag
(`mcr.microsoft.com/playwright:vX.Y.Z-jammy`) in `docker-compose.yml` (×2) and `.github/workflows/contribution.yml` (×4)
to match, and regenerate/verify the committed VRT snapshots so browser binaries and screenshots stay in sync. A mismatch
between the installed Playwright and the Docker image makes CI fail.

**`devtools-protocol`** — look at it whenever `@playwright/test` moves. Take the newest release that still passes
`npm run typecheck:tests --workspace=@porsche-design-system/js`, and keep the current one when a newer one fails.

**`@stencil/core`** — first regenerate `patches/@stencil+core+<version>.patch` for the new version, then bump the
dependency; otherwise `patch-package` fails on `postinstall`. [`stencil-patch.md`](stencil-patch.md) describes every
section of the patch and how to check the build afterwards.

**`@axe-core/playwright`** — bump it together with the fixes for the violations the new `axe-core` reports (see
[#4859](https://github.com/porsche-design-system/porsche-design-system/issues/4859)), then remove it from both held-back
lists.

**`@figma/code-connect`** — bump the exact pin in `packages/components/projects/figma-code-connect/package.json`, then
check the templates there: `npm run test:unit`, and `npm run figma:publish:dry` with `FIGMA_ACCESS_TOKEN` set (see
[`figma-code-connect.md`](./figma-code-connect.md)).

**`@porsche-design-system/*`** — do not bump manually; these are versioned and published by the release process.

## Updating Angular (versions vs. migrations)

Angular splits into two concerns that are handled separately:

- **Version ranges** (`@angular/*`, `ng-packagr`) — owned by `syncpack`. Bump them via `npm run npm:update` (pick the
  `@angular/*` family together so they move in lockstep), then `npm install` from the repo root. Keep `typescript`
  within Angular's `MAX_TS_VERSION` (`grep -r MAX_TS_VERSION node_modules/@angular/compiler-cli/bundles`); hold
  `typescript` back for the round if a bump would exceed that ceiling. `syncpack` never offers the deprecated
  `@angular/animations` and `@angular/platform-browser-dynamic`, so align their ranges with the rest of the family by
  hand (`@angular/animations` in `packages/components-angular` and the StackBlitz Angular starter,
  `@angular/platform-browser-dynamic` in `packages/components-angular` only).
- **Framework migrations** (code transforms) — owned by the
  [`packages/components-angular/scripts/ng-update.sh`](../packages/components-angular/scripts/ng-update.sh) wrapper
  (`npm run ng:update`).

> **Why a wrapper script?** Running `ng update` directly fails in this monorepo. Because dependencies are **hoisted** to
> the repo-root `node_modules`, `packages/components-angular` has no local `node_modules`, so `ng update` reports
> `Found 0 dependencies`. It also queries the npm registry for every dependency, including the **unpublished** private
> workspace packages (`@porsche-design-system/shared@0.0.0`, `@porsche-design-system/assets`,
> `@porsche-design-system/components-angular`), which aborts the run with a `404 Not Found`. The wrapper works around
> both by running `ng update` in an isolated, throwaway install that contains only the public Angular tooling.

1. `cd packages/components-angular`
2. `npm run ng:update` — lists available Angular updates/migrations (informational; no changes are written).
3. Bump the versions with `syncpack`: from the repo root run `npm run npm:update`, select the `@angular/*` family (and
   `ng-packagr`), then `npm install`.
4. Apply the framework migrations only (the wrapper runs the schematics in the isolated install and copies the changed
   source back into this package, leaving `package.json` and the lockfile to syncpack). `ng update` accepts only a
   single package with `--migrate-only`, so run it once per package:
   `npm run ng:update -- @angular/core --migrate-only --from=<old> --to=<new>`, then the same for `@angular/cli`.
5. Review the migration diff (`git diff packages/components-angular`) and run `npm install` again from the project root.

## Updating jsdom and the popover polyfill

`jsdom` and `@oddbird/popover-polyfill` must be bumped **together** and verified with a rebuild. Three properties are
easy to break:

1. **They are coupled.** Since `v0.7` the popover polyfill calls `CSS.escape` while applying its styles, and jsdom only
   exposes a `CSS` namespace from `v30` onwards. Bumping the polyfill alone on an older jsdom makes every
   `jsdom-polyfill` test file fail to load with `TypeError: Cannot read properties of undefined (reading 'escape')`.
2. **`jsdom` must stay hoisted.** It is declared in the **root** `package.json` (next to `vitest`) on purpose: since
   `v30` it declares an optional **peer** dependency (`canvas`, since `v31` `@napi-rs/canvas`), and npm nests any
   workspace-level declaration instead of hoisting it, after which root-level `vitest` cannot resolve the `jsdom`
   environment at all (`Cannot find package 'jsdom'`). Never move the declaration into a workspace. After bumping,
   verify:

   ```bash
   ls node_modules/jsdom                                        # must exist
   find packages -maxdepth 4 -name jsdom -type d -path '*node_modules*'   # must be empty
   ```

3. **jsdom 30's `CSS` namespace is not browser-faithful.** Its operations brand-check `this`, so consumers that cache
   them unbound break — most notably `jss` (`var nativeEscape = typeof CSS !== 'undefined' && CSS.escape`). jsdom 31
   exposes a real namespace, but the published polyfill still supports jsdom 30 (peer range `>=30.0.0`). The single
   `normalizeCssNamespace()` helper in `packages/shared/projects/testing/src/normalizeCssNamespace.ts` rebinds them.
   Import it via its dedicated deep export, never via the `testing` barrel (which would drag the Playwright configs and
   the W3C validator along):

   ```ts
   import { normalizeCssNamespace } from '@porsche-design-system/testing/normalize-css-namespace';
   ```

   It is called from the Vitest setups of `shared`, `components` and `components-react/react-ssr-wrapper` (all built
   **before** `components-js`, so they cannot use the polyfill) and is bundled into the published polyfill through
   `packages/components-js/projects/jsdom-polyfill/src/normalizeCssNamespace.js`. That local module is a one-line
   re-export and must stay: importing the helper directly lets Rollup treeshake the call away, because it proves the
   function body pure. `jsdom-build.spec.ts` asserts that the normalization survives in the built bundle. Upstream
   issue, fixed in jsdom 31: https://github.com/jsdom/jsdom/issues/4228. Remove the helper once the peer range drops
   jsdom 30.

The polyfill is bundled into `dist/components-wrapper/jsdom-polyfill/index.cjs`, so always rebuild before testing a
bump, then run the jsdom-based suites:

```bash
npm run build:jsdom-polyfill --workspace=@porsche-design-system/js
npm run test:unit:components-js:jsdom-polyfill
npm run test:unit:shared && npm run test:unit:components && npm run test:unit:components-react
```

Because the polyfill ships to consumers, a jsdom bump also raises **their** minimum jsdom version. Whenever that floor
changes, update all four places accordingly:

- the guard in `packages/components-js/projects/jsdom-polyfill/src/index.js` (throws an actionable error on older jsdom
  versions instead of a cryptic `TypeError` from within the popover polyfill),
- the optional `jsdom` peer dependency in `components-wrapper`, `angular-wrapper`, `react-wrapper` and `vue-wrapper`
  `package.json`,
- the testing pages under `packages/storefront/src/app/(main)/developing/{react,next-js,angular,vue}/testing`, and
- `packages/components/CHANGELOG.md`.
