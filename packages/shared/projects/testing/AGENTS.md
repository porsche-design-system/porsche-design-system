# AGENTS.md — Testing Helpers

> This file provides context for AI coding assistants working in `packages/shared/projects/testing/`. See the shared
> [`AGENTS.md`](../../AGENTS.md) and the root [`AGENTS.md`](../../../../AGENTS.md) for wider guidance.

## Overview

`@porsche-design-system/testing` holds what used to be `shared`'s `src/testing` (the Playwright base configs with their
viewport and theme constants, the W3C CSS validator, `assertDefined` and `normalizeCssNamespace`) and the test helpers
that more than one package uses: the Playwright helpers that `src/playwright/index.ts` exports, the axe fixture,
`testCoverage`, and `screenshotName` and `vrtSnapshotPathTemplate`, which name VRT screenshots. It is private, never
published, and ships TypeScript source: there is no build and no `dist`. Playwright compiles it because Node resolves
the workspace link to its real path outside `node_modules`, and Vitest compiles every `.ts` file whatever its path.
Consumers declare it in `devDependencies` as `"@porsche-design-system/testing": "0.0.0"`.

```text
src/
├── index.ts                    # `.`: the Playwright base configs, viewport and theme constants, vrtSnapshotPathTemplate, screenshotName, validateCssWithW3C, testCoverage
├── screenshotName.ts           # screenshotName and the two snapshot file-name patterns, exported from `.`
├── assertDefined.ts            # `./assert-defined`
├── normalizeCssNamespace.ts    # `./normalize-css-namespace`
├── axe.ts                      # `./axe`: createAxeTest, built on the shared test
├── playwright/
│   ├── index.ts                # `./playwright`: the shared test, expect and the helpers more than one package uses
│   ├── test.ts                 # test: Playwright's test plus the request routing, console guard, motion switch and snapshot recorder fixtures
│   ├── externalRequests.ts     # resolveExternalRequest: the routing outcome of one request
│   ├── consoleGuard.ts         # which console messages and page errors fail a test
│   ├── harnessPageConsole.ts   # messages the components-js harness pages log on purpose
│   └── snapshotRecorder.ts     # the snapshotRecorder fixture and the globalSetup of the base configs
├── snapshotLists.ts            # `./snapshot-lists`: writes and reads the lists in `snapshot-lists/` and finds orphans
├── vitest.ts                   # `./vitest`: vitestConfig, the base every Vitest config merges, and its pds-obsolete-snapshots plugin
└── vitestConsoleGuard.ts       # `./vitest-console-guard`: the setup file vitestConfig adds
tests/unit/                     # the specs of assertDefined, normalizeCssNamespace, testCoverage, validateCssWithW3C, consoleGuard, externalRequests, screenshotName and vrtSnapshotPathTemplate, the Vitest base config and its console guard, snapshotLists, snapshotRecorder, pds-obsolete-snapshots (vitestObsoleteSnapshots.spec.ts) and scripts/check-orphaned-snapshots.ts (checkOrphanedSnapshots.spec.ts), snapshotFileNames.spec.ts, the name check, and snapshotSpecFiles.spec.ts, the check that every snap file has its spec
tests/unit/fixtures/obsolete-snapshots/  # the Vitest suite that vitestObsoleteSnapshots.spec.ts runs
tests/unit/fixtures/snapshot-recorder/   # the Playwright suite that snapshotRecorder.spec.ts runs
biome-plugins/                  # the lint rules that require this package's Playwright test and vitestConfig
```

## What belongs here

- A helper belongs here once two or more packages use it. A helper that only one package uses stays in that package's
  `tests/*/helpers/`, even if another framework could use it; move it here when a second package needs it.
- Import nothing that builds after `shared`, such as `@porsche-design-system/component-meta`: this package's `typecheck`
  runs inside `shared`'s `build`. A suite that needs such data computes it and passes it in, as the components-js axe
  helper does with its deprecated-component exclusion.

## Rules for the exports

- **`.` must not load `@playwright/test` at runtime.** Vitest suites import it for `validateCssWithW3C` and
  `testCoverage`, and the files it re-exports import only Playwright types. Runtime Playwright code goes under
  `./playwright` or `./axe`.
- **`.` must not load `vitest` at runtime either; runtime Vitest code goes under `./vitest`.** The Playwright configs
  import `.`, and `vitest/config` loads Vite.
- **`./vitest` has no relative imports**, only bare specifiers such as `vitest/config`. Vite's config bundler
  externalizes this package, so Node loads the file directly and cannot resolve extensionless relative imports. That is
  why the guard is its own export, referenced by bare specifier in `setupFiles`. Vitest loads the guard, so it may
  import relatively.
- **Every barrel names its re-exports; never write `export *`.** Node runs this source as CommonJS, and the ESM
  Playwright configs of `examples` and `react-router` only see the names Node detects statically.
- Keep relative imports extensionless: the components-js test scopes do not allow `.ts` extensions.
- `@playwright/test` and `@axe-core/playwright` are `peerDependencies` as well as `devDependencies`, never
  `dependencies`: a second copy of `@playwright/test` aborts every run.
- A new subpath needs an entry in `exports` in `package.json`.

## The Vitest base config

A Vitest config is written as `mergeConfig(vitestConfig, defineConfig({ test: { … } }))` and keeps only its own
settings. `mergeConfig` replaces a scalar, skips `null` and `undefined` (so neither unsets a base value) and
concatenates arrays (so a package can add to `exclude` and `setupFiles` but never drop the base's entries). Every
override of a base setting carries a comment saying why.

The Biome plugin `biome-plugins/use-shared-vitest-config.grit` fails `npm run lint` on a `*vitest*.config.*` file whose
default export is anything other than `mergeConfig(vitestConfig, …)`. `linter.includes` in `biome.json` ends with that
glob, so it also reaches the configs of packages excluded from linting. It reads the code, not the meaning: a config
that exports a `const`, wraps the call or renames the import fails too, so write it in the shape above.

`vitestConfig` also adds the plugin `pds-obsolete-snapshots`, which fails a local run on an obsolete `.snap` entry. See
"Orphaned snapshots".

## Console guard

`vitestConfig` adds `vitest-console-guard` as the first setup file, so it runs before a package's own. It fails:

- a test that calls `console.warn` or `console.error`;
- a file that logs at import time, in `beforeAll` or `afterAll`, in a cleanup `beforeAll` returns, in a file fixture's
  teardown, or from a timer that fires after the file's last test;
- a test that triggers a jsdom error, such as `Not implemented: HTMLFormElement's requestSubmit() method`.

The message names the method and the formatted text. Declare expected output in the test that causes it:

- **console:** `vi.spyOn(console, 'warn').mockImplementation(() => {})` plus an assertion on the spy. A spy without
  `mockImplementation` calls through and still fails.
- **jsdom:** stub the API jsdom does not implement. jsdom reports to its virtual console, not to `console`, so a console
  spy cannot declare it.

Output from a timer that fires after its test is blamed on the next test. The message names the text, so search for it.
Output outside a test is also printed, because Vitest runs no hooks in a file whose tests are all skipped, so the guard
cannot fail that file. `console.log` is not guarded.

## The shared Playwright `test`

Every Playwright spec and test helper imports `test` from `@porsche-design-system/testing/playwright`, never from
`@playwright/test`. It adds four automatic fixtures. Three are attached to the test's browser context: request routing,
the console guard and the motion switch. The fourth, `snapshotRecorder`, is not, and is described under "Orphaned
snapshots". The Biome plugin `biome-plugins/use-shared-playwright-test.grit` fails `npm run lint` on a named, default or
namespace import of it from `@playwright/test`, on a re-export and on a `require`, smoke suite included. `biome.json`
attaches it to the spec and helper globs and to every storefront file.

**The rule reaches a new directory of Playwright specs or test helpers without an edit to `biome.json`.**
`linter.includes` excludes five packages from linting (`assets`, `components-angular`, `components-js`,
`components-react`, `components-vue`), re-includes all their directories with one glob, and excludes every path with a
dot in its last segment, so only the spec and helper files named after it are linted there. A directory with a dot in
its name is not entered, and a sixth package excluded from linting has to be added to that glob.

### Request routing

Each request gets exactly one outcome, checked in this order (`resolveExternalRequest` in
`src/playwright/externalRequests.ts`):

| #   | Request goes to                                                                      | Outcome                                                                                        |
| --- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| 1   | the host `localhost` or `127.0.0.1`, on any port                                     | not intercepted                                                                                |
| 2   | the PDS CDN, `cdn.ui.porsche.com` or `cdn.ui.porsche.cn`, `/porsche-design-system/…` | answered with the same path from `serve-cdn` on `http://localhost:3001`, aborted if that fails |
| 3   | an origin in `externalRequests.stubs`                                                | answered with that fixed reply                                                                 |
| 4   | an origin in `externalRequests.allowedOrigins`                                       | goes to the network                                                                            |
| 5   | anything else                                                                        | an image gets a placeholder SVG (`images: 'abort'` aborts it), every other request is aborted  |

**An aborted request fails the test.** The fixture collects the URLs it aborts and throws `Aborted external requests`
with that list when the test ends. It does not go through the console guard, because each browser logs an abort
differently. A request the test needs gets an entry in `stubs` or `allowedOrigins`.

### The three options

All three are Playwright options, set in the suite config's `use` or with `test.use`:

```ts
// packages/components-js/tests/e2e/config/playwright.config.ts
use: {
  expectedConsole: [
    /parser-blocking, cross site .* is invoked via document\.write/,
    /was preloaded using link preload but not used within a few seconds/,
  ],
},

// packages/examples/projects/pages/tests/vrt/specs/templates/personalized-mailing-video.vrt.ts, inside the describe of the video modal
test.use({ externalRequests: youtubePlayerStub });
```

**Stub or allow an origin on the tests that need it, not for the whole suite.** Every other test of the suite then still
fails on a request to that origin.

- `externalRequests` (`{ stubs, allowedOrigins, images }`, default `{}`) configures rows 3 to 5. `false` switches
  routing off. Only the smoke suite does that, so it runs with the guard on and no routing, against the live CDN. A
  `test.use({ externalRequests })` replaces the suite config's object and does not merge into it, so a spec that changes
  routing spreads the parts of the suite's value it wants to keep.
- `expectedConsole` (`RegExp[]`, default `[]`) lists what the test expects. A pattern is tested against the message text
  followed by a space and its source URL. Uncaught page errors can be declared too, and a pattern is then tested against
  the error message.
- `motion` (`'off' | 'on'`, default `'off'`) decides whether components animate. `'off'` sets `--p-transition-duration`
  and `--p-animation-duration` to `0s` on `:root`. `'on'` leaves the components' own durations in place. Both set
  `--p-temporary-spinner-stroke-dasharray: 40` and `--p-temporary-toast-skip-timeout: true`. The rule is a stylesheet
  the fixture adopts on every document of the context through an init script, not markup in the page's HTML. Adopted
  stylesheets come after the document's own, so it beats a page's own `:root` rule of the same specificity and
  importance. It loses to an inline `style` on `<html>`, to an `!important` declaration, and to a declaration on an
  element below `:root`, which overrides the inherited value for that element's subtree, as `toast.e2e.ts` does on
  `p-toast`. Switch motion on with the `motion` option, in `test.use` or in a suite config's `use`. The smoke suite
  config sets `'on'`. The Biome plugin `biome-plugins/use-motion-option.grit` fails `npm run lint` when a spec or test
  helper names either variable in a string or template literal. `biome.json` exempts `shared-test.e2e.ts`, whose tests
  read the variables, and `toast.e2e.ts`.

### Declaring expected console messages

- **Add to the suite's patterns, do not replace them.** A spec adds patterns with the function form. A plain
  `test.use({ expectedConsole: [...] })` replaces the suite config's patterns.

  ```ts
  test.use({
    expectedConsole: async ({ expectedConsole }, use) => use([...expectedConsole, /pattern/]),
  });
  ```

- **Declare a message once.** A message that one test or one spec file expects goes on that test or describe. A message
  that more than one file expects goes in a shared file: the suite config, or a shared map the specs can read. The
  storefront keeps such a map by URL for both suites in `packages/storefront/tests/helpers/expectedConsole.ts`.
- `harnessPageConsole` is the shared map of the component suites. It maps each components-js harness page to the
  messages it logs on purpose. A spec that expects one of those messages, in any wrapper's suite, takes the patterns
  from it instead of repeating them, whether it renders the page or not.
- **Nothing checks that a declared pattern ever matched.** A dead entry stays silent, so remove a declaration when its
  cause is fixed, as the `#4800` TODO entries in the storefront record must be.

### What the fixtures do not cover

- **A spec's own `page.route` or `context.route` wins over the fixture.** Inside a catch-all spec route, call
  `route.fallback()` for the requests the spec does not answer itself, which hands them to the fixture.
  `route.continue()` sends them straight to the network.
- **`browser.newContext()` bypasses all three fixtures.** They are attached to the test's `context`, so a context a spec
  creates itself is not routed, not guarded and keeps its motion.

## Screenshot names

The naming convention for VRT screenshots and Playwright text snapshots is written in
[`docs/snapshot-naming.md`](../../../../docs/snapshot-naming.md). Two functions from `.` apply it.

- **`screenshotName()` builds every VRT screenshot name.** A spec passes the parts by name, and their types allow only
  the documented values. It throws on a subject that is not lowercase words joined by single dashes. Pass its result
  straight to `toHaveScreenshot` or `toMatchSnapshot`.
- **It returns a one-element list, not a string.** When Playwright writes the `-actual.png` into the results folder, it
  shortens a name passed as text to 60 characters with a hash in the middle, and `prepare-vrt-snapshots` cannot map such
  a name back to its baseline. A name passed as a list is not shortened. Playwright does not document that, so a later
  version can change it.
- `vrtSnapshotPathTemplate()` returns the `snapshotPathTemplate` of every VRT config and appends `--` and the project to
  the name. Without an argument it is `{testDir}/__screenshots__/{arg}--{projectName}{ext}`, the template of
  `playwrightConfigVRT`. `baselinesFrom` points a suite at another package's baselines: Angular, React and Vue at
  `components-js`, React Router at `nextjs`. `project` fixes the ending where the project name is not the engine. The
  examples projects are named `vrt-desktop-chrome` and `vrt-mobile-safari`, so their config passes `chrome` or `safari`.
- `prepare-vrt-snapshots` (`packages/shared/src/scripts/vrt/prepareVRTSnapshots.ts`) writes the same `--chrome.png` or
  `--safari.png` ending when it turns a failed run's `-actual.png` into a baseline. It cannot import the template
  function, because this package depends on `shared`. Change both together.
- `screenshotFileNamePattern` and `textSnapshotFileNamePattern` are exported next to the helper.
  `tests/unit/specs/snapshotFileNames.spec.ts` tests every tracked file in the seven snapshot folders against them.

## Orphaned snapshots

An orphaned snapshot is a reference file (`*.png`, `*.txt` or `*.aria.yml`) in a snapshot folder that no matcher
compared against.

**The shared `test` records every snapshot path a matcher compares against.** Its automatic `snapshotRecorder` fixture
appends the path to a list in `snapshot-lists/` at the repo root, one file per suite, project, shard, run and worker.
The folder is git-ignored. A path is recorded only when the matcher runs, so the files of a skipped test are orphans.

Six folders are checked, each by its own job in `.github/workflows/test.yml`. A job runs after the suites that use its
folder and fails on an orphan.

| Folder                                                                      | Job                                     |
| --------------------------------------------------------------------------- | --------------------------------------- |
| `packages/components-js/tests/vrt/specs/__screenshots__`                    | `orphaned-snapshots-components-js-vrt`  |
| `packages/components-react/projects/nextjs/tests/vrt/specs/__screenshots__` | `orphaned-snapshots-nextjs-vrt`         |
| `packages/examples/projects/pages/tests/vrt/specs/__screenshots__`          | `orphaned-snapshots-examples-vrt`       |
| `packages/styles/tests/vrt/specs/__screenshots__`                           | `orphaned-snapshots-styles-vrt`         |
| `packages/components-js/tests/a11y/specs/a11ytree/__snapshots__`            | `orphaned-snapshots-components-js-a11y` |
| `packages/components-js/tests/e2e/specs`, only inside `*-snapshots` folders | `orphaned-snapshots-components-js-e2e`  |

`packages/storefront/tests/vrt/specs/__screenshots__` is not checked while the `storefront-vrt` job in
`.github/workflows/test.yml` is commented out.

Run the check locally against the lists your own runs wrote:

```bash
npm run check:orphaned-snapshots -- --folder packages/styles/tests/vrt/specs/__screenshots__
npm run check:orphaned-snapshots -- --folder packages/styles/tests/vrt/specs/__screenshots__ --fix
```

**Run `--fix` only after a complete local run of every suite that uses the folder.** `--fix` deletes every orphan, and a
list holds only the paths of the tests that ran.

**A config that replaces `globalSetup` must call the shared one.** The base configs set it to
`src/playwright/snapshotRecorder.ts`, which sets `PDS_SNAPSHOT_RUN_ID`, the run id in every list name. Without it the
fixture throws `PDS_SNAPSHOT_RUN_ID is not set`. `packages/examples/projects/pages/playwright.config.ts` builds its
config without spreading a base config and sets `globalSetup: playwrightConfigE2E.globalSetup`.

**The fixture relies on `testInfo._resolveSnapshotPaths`, a private Playwright method.** It wraps the method and records
the path when a matcher asks with `updateSnapshotIndex`. When an upgrade removes the method, the fixture throws with the
installed Playwright version, and `tests/unit/specs/snapshotRecorder.spec.ts` fails: it runs Playwright on a fixture
config and expects the one recorded path.

**Vitest fails a local run on an obsolete `.snap` entry**, an entry no test checked. Vitest itself fails on one only in
CI. The plugin `pds-obsolete-snapshots` in `vitestConfig` fails a local run too and lists the entries. Run with `-u` to
remove them. A tracked `__snapshots__/<spec>.snap` whose spec file is not next to the `__snapshots__` folder fails
`tests/unit/specs/snapshotSpecFiles.spec.ts`, except in `packages/storefront/tests/unit/specs/__snapshots__/markdown/`
and `packages/components/projects/figma-code-connect/tests/unit/specs/__snapshots__/`.

## W3C CSS validator

`validateCssWithW3C` sends CSS to the public validator at `jigsaw.w3.org`, which limits the requests of an address. CI
runners share theirs with others, so the validator sometimes answers HTTP 429, and the helper then rejects with a
`W3CRateLimitError`.

**A spec skips its test on a `W3CRateLimitError` and fails on every other error**, as the `w3c-validation.spec.ts` of
`stylesheets` and `tailwindcss` do. The note of the skip names the file that was not validated. Invalid CSS that comes
in while the validator refuses requests therefore fails a later run, not the one that introduced it.

## `normalizeCssNamespace` ships in a published bundle

The published `jsdom-polyfill` (`packages/components-js/dist/components-wrapper/jsdom-polyfill/index.cjs`) bundles
`src/normalizeCssNamespace.ts`, compiled by the TypeScript step in
`packages/components-js/projects/jsdom-polyfill/rollup.config.js`. After changing the file, rebuild with
`npm run build:components-js`, run `npm run test:unit:components-js:jsdom-polyfill` (`jsdom-build.spec.ts` asserts the
call survives in the bundle) and check the diff of `index.cjs` before calling the change internal.

## Commands

```bash
npm run typecheck --workspace=@porsche-design-system/testing     # also runs inside shared's typecheck and build
npm run test:unit --workspace=@porsche-design-system/testing     # also runs inside npm run test:unit:shared
```
