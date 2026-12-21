# Open Source Software Review Toolkit (ORT)

The OSS Review Toolkit (ORT) aims to assist with the tasks that commonly needs to be performed in the context of license
compliance checks, especially for Free and Open Source Software dependencies.

The workflow `.github/workflows/ort.yml` runs the ORT analyzer from an image that OSO provides and sends the result,
`analyzer-result.yml`, to OSO. OSO reviews it as the one project `porsche_design_system`. `.ort.yml` in the repository
root decides what the analysis contains.

## FAQ

### When should the ORT - Analyzer be running?

A zipped ORT analysis file, `analyzer-result.yml`, is generated on every first day of month and is sent by GitHub
Actions to OSO automatically.

### How can I run the ORT - Analyzer manually?

Start the `OSS Review Toolkit` workflow with **Run workflow** or `gh workflow run ort.yml --ref main`. A manual run
analyzes and uploads the result as the artifact `ort-analysis`, but does not send it to OSO. To send it as well, e.g.
after a scheduled run failed, tick **Send the result to OSO Jenkins** or add `-f send=true`.

### How do I see what OSO last received?

`gh run list --workflow=ort.yml` lists the runs. Only a `schedule` run and a manual run with `send` reach OSO, and only
when the step `Send` succeeded:

```bash
gh run view <run-id> --json jobs --jq '.jobs[0].steps[] | select(.name == "Send") | .conclusion'  # success or skipped
```

Check this before you answer OSO. Do not assume that the monthly run happened: after 2026-09-01 none started on October
1, November 1 or December 1. This is not specific to ORT. Code Scanning, due every Monday, started on 4 of 13 Mondays
between September 21 and December 14. The cause is not known.

### Which projects does the analysis contain?

Everything the monorepo delivers, and nothing else, see
[What the analysis has to cover](#what-the-analysis-has-to-cover). The path excludes in `.ort.yml` list only the
workspaces that deliver nothing, so a new workspace is analyzed until it is added there.

### Where does the OSS notice of OSO go?

Into `OSS_NOTICE` in the repository root, which is the only copy. Every npm package ships that file, and the `prebuild`
of the storefront copies it to `public/assets/compulsory-statement.txt`, the download on its License page.

### Where can I check FOSS status report?

[OSO service desk](https://skyway.porsche.com/jira/plugins/servlet/desk/portal/261)

### Where can I access the list of licenses which can be used in product development lifecycle?

[Porsche License List](https://skyway.porsche.com/confluence/download/attachments/89643039/23112020_Porsche%20Lizenzliste.xlsx?version=2&modificationDate=1611828503000&api=v2)

## What the analysis has to cover

A dependency matters to OSO when its code reaches a user in something we deliver. ORT only knows npm workspaces, so each
delivered thing is analyzed through the workspaces it is built from:

| We deliver                                                                                      | Analyzed through                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The npm packages `@porsche-design-system/components-{js,angular,react,vue}`                     | `packages/components-{js,angular,react,vue}/dist/*-wrapper`, the build output that is published                                                                                                                                                                                                                                   |
| Their subpackages, such as `./tokens`, `./emotion` or `./partials`, and the generated `skills/` | The workspace each one is built from, see the table in [`public-api.md`](public-api.md#published-subpaths-and-where-they-come-from); `./ssr` of `components-react` comes from `packages/components-react/projects/react-ssr-wrapper`. A folder that the build copies into a wrapper is no workspace, so ORT does not see it there |
| The components, bundled into `components-js`                                                    | `packages/components`, `packages/shared`, `packages/components-js/projects/components-manager-core` and the root `package.json`, which declares `jss` and `change-case`                                                                                                                                                           |
| The assets on the CDN: icons, fonts, flags, crest, marque, model signatures                     | `packages/assets` and its projects                                                                                                                                                                                                                                                                                                |
| The Storefront, https://designsystem.porsche.com, with its examples                             | `packages/storefront` and what is built into it: `packages/examples` with its three projects, `packages/shared/projects/story-generator`, `packages/storefront/projects/{docs-components,stackblitz}`, `packages/tokens/projects/tokens-meta`                                                                                     |

Excluded is what delivers nothing: the workspaces `packages/components-{js,angular,react,vue}` themselves (build setup
and demo apps), the `package.json` templates of the wrappers, `components-manager-cli`, the example apps `nextjs` and
`react-router`, `figma-code-connect`, the project templates sent to StackBlitz, the preview app `packages/styles`, the
build orchestration `packages/utilities`, the test helpers `packages/shared/projects/testing` and all tests. Each
exclude in `.ort.yml` states its reason.

## How ORT reads the monorepo

This is what the results show for the image of OSO, `ort_version: PORSCHE-84.0.0` (`analyzer.environment` in the
result). It is a fork whose source we do not have, and upstream ORT differs in places: current upstream fills the scopes
from each `package.json` and follows peer dependencies, this image does neither. So check a claim with a run, not with
the upstream source.

### Projects and packages

- The root `package.json` and every npm workspace become one **project** each, with the id
  `NPM:@porsche-design-system:<name>:<version>`. A private workspace has the version `0.0.0`. These entries are our own
  code, not third-party packages and not dev dependencies.
- Third-party code is listed as **packages** (`analyzer.result.packages`), e.g. `NPM::jss:10.10.0`.
- A `package.json` that is no workspace is no project: the wrapper templates in
  `packages/components-*/projects/*-wrapper` were not in the result while no pattern excluded them.

### Path excludes

- Patterns are Ant globs: `*` matches one path segment, `**` any number of them, and there is no negation. `dir/**` also
  matches `dir` itself.
- A workspace leaves the result only when a pattern matches its **directory**. A pattern that matches nothing but its
  `package.json` keeps the project in the result: until December 2026 `packages/components-react/package.json` was
  excluded that way, and the project `react:0.0.0` was still listed.
- So exclude a workspace with all below it by `dir/**`, and a workspace without its sub-projects by `dir`. `.ort.yml`
  names `dir/package.json` next to each `dir` as well. No run has shown that this second pattern is needed.
- **An excluded workspace is cut from the dependency tree of every project that depends on it, together with all of its
  own dependencies.** `main` excluded `packages/shared/**` until December 2026: the tree of the Storefront held no
  `docs-components`, and `hast-util-to-mdast` was missing from the whole result. A test run that excluded
  `packages/examples/**` as well lost the examples from that tree in the same way. Never exclude a workspace that a
  delivered workspace lists in its `dependencies` or `devDependencies`. The one exception is
  `@porsche-design-system/testing`, which only tests use.

### Scopes

- The result holds one scope, `dependencies`. `.ort.yml` excludes the scope `devDependencies`.
- A project lists in `dependencies` what its `package.json` declares as `dependencies`, `optionalDependencies` or
  `devDependencies`, minus every package that carries `"dev": true` in `package-lock.json`. npm sets that flag on a
  package that is reachable through `devDependencies` only, seen across all workspaces, excluded ones included.
- Checked on the root project: it declares 4 `dependencies` and 50 `devDependencies`. The 33 packages with the flag are
  missing from its scope, as is the excluded workspace `testing`. The other 20 are in it.
- So a `devDependency` counts as a dependency as soon as any workspace reaches that package another way, for instance as
  a `dependency` or an optional peer. This is why build tools such as `webpack`, `vite`, `sass` and `tsx` are in the
  result. On 2026-12-15, 127 of the 539 packages were in it for this reason only. They are not delivered, so here the
  result reports more than it has to.
- The risk is the other way round: a package whose code we bundle, but which carries the flag, is missing from the
  result. It appears once an analyzed workspace declares it in `dependencies`.

### Peer dependencies

- The `peerDependencies` of a project are not followed. The published `components-react` lists `components-js` as its
  only dependency, not `react`.
- `react`, `vue`, `rxjs`, `tailwindcss` and `jsdom` are in the result because another analyzed project reaches them,
  e.g. the Storefront declares `react`. `@angular/*`, `ag-grid-angular`, `ag-grid-vue3` and `ag-grid-enterprise` are not
  in it.
- The scope exclude `peerDependencies` in `.ort.yml` matches no scope. It only states the intent: the consuming project
  provides its peers.

### Issues

After `npm ci`, ORT runs `npm list` and turns each problem it prints into an issue. An unresolved issue fails the
workflow. `resolutions` in `.ort.yml` explains the ones we accept.

## Checking a change to `.ort.yml`

Run the workflow on the branch. It uses the `.ort.yml` of that branch and sends nothing:

```bash
gh workflow run ort.yml --ref <branch>
gh run list --workflow=ort.yml --limit 3                     # the run id
gh run download <run-id> --name ort-analysis --dir tmp/ort   # tmp/ is ignored by git
grep 'definition_file_path:' tmp/ort/analyzer-result.yml     # the analyzed projects
grep -m1 '"NPM::jss:' tmp/ort/analyzer-result.yml            # is a package in the result?
grep -m1 '"NPM:@stackblitz:sdk:' tmp/ort/analyzer-result.yml # the same for a scoped package
```

A run takes about 15 minutes, and its artifact is kept for 7 days. Then check:

1. The projects are the delivered workspaces of [What the analysis has to cover](#what-the-analysis-has-to-cover). On
   2026-12-15, with v4.12.0, the result held 38 projects, 539 packages and no issue.
2. No analyzed workspace lists an excluded workspace in its `dependencies` or `devDependencies`, except
   `@porsche-design-system/testing`.
3. A package you expect is in the result, and so are the packages below it.

## Questions OSO has asked

### "The result contains a lot of dev dependencies like `NPM:@porsche-design-system:examples:0.0.0`" (December 2026)

The entries OSO listed were, among others, `emotion`, `examples`, `examples-framework`, `examples-pages`,
`examples-stories`, `figma-code-connect`, `flags`, `font-face`, `fonts`, `icons`, `js`, `jsdom-polyfill`, `marque` and
`meta-icons`, all with the version `0.0.0`.

- They are projects, not dependencies: each one is a private workspace of the monorepo, see
  [Projects and packages](#projects-and-packages).
- We then excluded every workspace that delivers nothing. That removed 12 projects, among them `figma-code-connect` and
  `js` from the entries above. 3 delivered workspaces that had been excluded came in: `shared`, `docs-components` and
  `story-generator`. 47 projects became 38.
- The others stay on purpose, because their code is delivered: `emotion` and `jsdom-polyfill` are subpackages of the npm
  packages, `flags`, `font-face`, `fonts`, `icons`, `marque` and `meta-icons` are the assets, and the `examples`
  workspaces are part of the Storefront. Without them their third-party dependencies would be missing from the result.
