# Figma Code Connect — pull, generate, publish

How this repository makes Figma's Dev Mode and the Figma MCP server show PDS snippets instead of generated markup. The
code is the workspace `packages/components/projects/figma-code-connect` (`@porsche-design-system/figma-code-connect`);
run its commands from that folder or from the root with `--workspace=@porsche-design-system/figma-code-connect`. The
Figma library it reads and publishes to is the URL in `codeConnect.interactiveSetupFigmaFileUrl` of `figma.config.json`.

## How it works

1. **Generate.** `npm run figma:generate` pulls the library's component sets, their property definitions and the node
   ids of its published icon components into memory, walks component-meta and writes four templates per component, one
   per label, plus the icon batches into `generated/`, which git ignores. It prints a design line for every change only
   design can make in Figma and an accepted-gap cleanup for every accepted gap Figma made obsolete. A component whose
   set is missing in the library keeps its accepted gaps, because without the set nothing shows that one is closed. A
   component set pairs with the PDS component whose tag is `p-` and the set's name, lowercased, so a `fig-` set, which
   only Figma needs, never pairs. The rules that pair a PDS prop or slot with the Figma property of the same name are in
   `figma/generate.ts`. For a property no rule places it reads the library's earlier versions (`figma/history.ts`): a
   key keeps its `#<id>` through a rename, and a VARIANT, which has none, is matched by its options, so the line says
   `Rename "compacta" back to "compact"` instead of asking for an add and reporting an unknown property.
2. **Render.** A template reads each PDS prop and slot by name when the snippet renders, with Figma's getters
   (`figma/helpers/read.ts`). **A property the Figma component lacks is left out of the snippet**, so every component
   publishes, and a property design adds or renames shows up once the library is published, with no new publish. A
   required prop is the exception: it is written anyway, so the snippet compiles in React.
3. **Publish.** `npm run figma:publish` runs `figma:generate -- --check`, then per label has Figma render every template
   (preview, once more for each that failed) and validate every record's node (dry run), and uploads what passed with
   `--force`, which overwrites a mapping a designer made in Figma's UI. A record Figma refuses, or could not be reached
   for, keeps its previous version and is listed.

Nothing here edits design: `figma connect publish` only attaches records to existing component nodes.

## The workflow

`.github/workflows/figma-code-connect.yml` has three jobs. Each is skipped unless the repository variable
`FIGMA_CODE_CONNECT_ENABLED` is `true`, and none gates a merge or the release: only the release announcement waits for
them, whatever their result. On `main`:

- `publish` republishes every record of the latest release, the highest stable tag. `.github/workflows/release.yml`
  calls it after a release it created on `main`, once the pinned docs every snippet links are up, and a dispatch with
  `publish` ticked runs it by hand. Nothing publishes between releases, so Dev Mode never shows a prop npm does not ship
  yet.
- `design-lines` runs `figma:generate` on the latest release and `.github/actions/notify-slack-figma-change`, which
  sends the design lines to Slack. It runs next to `publish` when `release.yml` calls the workflow, every Monday at
  06:00 UTC and on every dispatch, and never in a merge's run. **Design follows what npm ships, never `main`**: a rename
  or delete design made for `main`'s code would drop the prop from every released record until the next release, and an
  add would offer a property npm does not ship yet. **Only `figma/accepted-gaps.json` comes from `main`**: a gap
  accepted after the release sends no line from the next run on, and accepting a gap only removes a line.
- `accepted-gaps` runs `figma:generate` on `main` every Monday at 06:00 UTC and on a dispatch without `publish`. When
  Figma has closed a gap `figma/accepted-gaps.json` still accepts, it opens an issue carrying the corrected file and
  assigns the Copilot coding agent, which commits it with the snapshots and opens the pull request. One issue at a time;
  nothing happens while the file is current. No other job acts on a stale file, so a closed gap stays in it for up to a
  week.

A pull request runs everything but the upload: `Contribution` calls the same workflow after the pull request's deploy,
and its `Dry Run` job runs `figma:generate` and `figma:publish:dry` with the same token. The deploy skips forks and
bot-authored pull requests, so they get no dry run and see their lines in a later pull request's; a pull request whose
build, tests or deploy failed gets none until they pass. The `figma:generate` step's log lists every design line and
accepted-gap cleanup, those already open on `main` included. The dry run is red when generation fails, a template does
not render twice in a row or Figma refuses a record. It only warns when Figma cannot be read or reached, and when
`figma/accepted-gaps.json` accepts a gap Figma has closed: design closes a gap in Figma, not in the pull request, so the
step prints the diff and attaches the corrected file as the artifact `accepted-gaps.json`, and the `accepted-gaps` job
delivers it to `main`. No job needs the dry run, so it holds back neither a merge nor the preview. The package's
typecheck and unit tests run in the `Figma Code Connect` job of `.github/workflows/test.yml`, on every pull request.

Each `publish` run:

1. Checks out the latest release, whatever started it, so a re-run of an older release publishes the newest one.
2. Runs `figma:generate` and `figma:publish`, which uploads every record of every label. Every template links the docs
   of the PDS version it was generated from (`designsystem.porsche.com/v4.8.0/…`), so a release changes every record
   anyway. The artifact `code-connect-generated` carries everything generated.

Each `design-lines` run:

1. Checks out the latest release, as `publish` does, replaces `figma/accepted-gaps.json` with `main`'s, and runs
   `figma:generate`.
2. Sends the design channel on Slack every open design line
   ([`slack-notifications.md`](./slack-notifications.md#figma-change-needed)), and nothing when there is none. A line
   comes again with each release and each week until design makes the change. A change a designer makes in Figma after a
   release, such as renaming a property the released code reads, reaches design within the week, and is in every pull
   request's dry-run log before that. An accepted gap Figma has closed sends nothing: the run never checks
   `figma/accepted-gaps.json`. The `accepted-gaps` job does, and every pull request's dry run warns until `main` has the
   corrected file.

**The run is red when it cannot do its job or Figma refused a record**: Figma could not be read or reached, generation
failed, publish failed as a whole, from a token, network or CLI error, or Figma refused a record. A template Figma
cannot render twice in a row and a record it refuses keep their previous record while everything else goes up, and the
run turns red at the end, as nothing retries them before the next release; every pull request's dry run is red until a
developer fixes them. A template whose preview did not reach Figma keeps its previous record too; the run ends with exit
2, red, where a pull request's dry run only warns. Design lines never make it red. A red run reaches the engineering
channel through the failure notifier ([`slack-notifications.md`](./slack-notifications.md#pipeline-failure)). Re-run the
failed job: both jobs always read the latest release, and a re-run of `design-lines` sends the whole list again. A
dispatch sends the design lines at any time and, with `publish` ticked, also republishes the latest release, as a
release does.

| Problem                  | Cause                                                                                                                                       | Where it shows                                                                       | What to do                                                                                                                                                                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Figma could not be read  | `figma:generate` exited 2, or `figma:publish` in its pull, a preview or the validation: a token, network or API error                       | A red run. Slack gets nothing                                                        | Fix the token or re-run                                                                                                                                                                                                                                                                    |
| Generation failed        | `figma:generate` exited 1, a repository mistake such as two properties feeding one template variable, or the CLI could not parse a template | A red run, and every pull request's dry run                                          | Fix it in a pull request, whose `Figma Code Connect` job reproduces it. Nothing was published                                                                                                                                                                                              |
| Records Figma refused    | A template Figma could not render in preview twice in a row, a node that is gone or is no component set, or a generator bug                 | A red run once everything else is up, and every pull request's dry run too           | A Figma hiccup: re-run. Otherwise fix the template, the node or the generator; the record keeps its previous version                                                                                                                                                                       |
| Accepted-gap cleanup     | An accepted gap is no longer a gap                                                                                                          | A warning with the artifact in every pull request's dry run, and every run's log     | Nothing in a pull request that did not change the file: Monday's `accepted-gaps` job delivers the corrected file to `main`. By hand: commit the dry run's artifact in place of `figma/accepted-gaps.json`, then `npm run test:unit -- -u` in the package and commit the snapshots it wrote |
| Design must change Figma | The design lines                                                                                                                            | The design channel on Slack after each release and every Monday, and every run's log | Nothing, unless Figma will never carry it: see the package's [`AGENTS.md`](../packages/components/projects/figma-code-connect/AGENTS.md)                                                                                                                                                   |
| Publish failed           | `figma:publish` exited 1: an unreadable template, or a token, network or CLI error                                                          | A red run                                                                            | Read the log, then re-run or dispatch. Labels upload one after another, so the labels before the failure may be up                                                                                                                                                                         |

## Setup

- The repository variable `FIGMA_CODE_CONNECT_ENABLED` set to `true`, and the secrets `FIGMA_ACCESS_TOKEN`,
  `SLACK_BOT_TOKEN` and `SLACK_DESIGN_CHANNEL_ID` ([`slack-notifications.md`](./slack-notifications.md#secrets)), set by
  a repository admin. The `accepted-gaps` job reads `GH_COPILOT_AGENT_TOKEN`, the user token
  `.github/workflows/weekly-dependency-agent.yml` describes; it only opens and assigns an issue.
- The Figma token is a personal access token of an Organization member with a Dev or Full seat, with the scopes **File
  content: Read**, **Library content: Read**, **File versions: Read** (`file_versions:read`, for the history; without it
  history is a notice, never a failure) and **Code Connect: Write**; the token dialog shows the Code Connect scope only
  to organization members, not guests. Figma recommends a Plan Access Token for CI, but its scope set is fixed and the
  docs do not list Code Connect write in it, so check that a publish works with one before storing it.
- A local token is optional: pull requests run the dry run and a release publishes; only `figma:unpublish` and testing
  against another file need one. Locally the token goes in the package's git-ignored `.env`. The `figma connect` CLI
  loads that file itself; `figma:generate` reads the token from the environment, and so do `figma:publish` and
  `figma:publish:dry`, which start with `figma:generate -- --check`. Export it first: `set -a; . ./.env; set +a`.

## Commands

| Command                     | Talks to Figma | What it does                                                                                                                                                                                                                                                                                                         |
| --------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run figma:generate`    | Yes            | Pulls and writes `generated/`, prints the design lines and the accepted-gap cleanups. Exit 2: Figma could not be read; exit 1: a repository mistake. `-- --check` compares instead of writing and also fails on a stale or leftover file                                                                             |
| `npm run figma:parse`       | No             | Prints, per label, the JSON Figma would receive                                                                                                                                                                                                                                                                      |
| `npm run figma:preview`     | Yes            | Figma renders every template at its default property values; exit 1 lists every template that did not render                                                                                                                                                                                                         |
| `npm run figma:publish:dry` | Yes            | Everything `figma:publish` does except the upload, with the same exit codes                                                                                                                                                                                                                                          |
| `npm run figma:publish`     | Yes            | Exit 0: every record is up. Exit 1: `--check` failed, the CLI failed as a whole, or Figma refused a record, which keeps its previous version while everything else goes up. Exit 2: Figma could not be read or reached, in the pull, a preview or the validation; what it could not check keeps its previous version |
| `npm run figma:unpublish`   | Yes            | Removes the records; Dev Mode falls back to generated markup                                                                                                                                                                                                                                                         |
| `npm run test:unit`         | No             | The reader, the generator, the CLI's output against a stand-in for Figma's API and a snapshot of every generated file; `-- -u` updates the snapshots                                                                                                                                                                 |

The pull is `GET /files/:key/component_sets`, `GET /files/:key/nodes` per 25 component sets and
`GET /files/:key/components`. A property no rule places adds `GET /files/:key/versions` once and
`GET /files/:key/nodes?version=…` per version read and 25 sets with such a property, at most 40 versions and 90 days
back and one every 3 s: the oldest reachable version first, which settles a key whose id carried a PDS name there and
drops a property that already carries its name there, then newest first until each remaining property has appeared. Only
history waits out a rate limit, once and for up to a minute; a longer one, a second one or history that cannot be read
is a notice, and the lines come without it. `-- --check` and `-- --no-history` read no history: a check follows the run
that printed the lines, and the publish job passes `--no-history` because the design-lines job sends them. To render one
component across its property combinations:
`npx figma connect preview <file> --config <label config> --unique --output json`.

## When something changes

- **A prop, slot, allowed value or component in code:** follow the package's
  [`AGENTS.md`](../packages/components/projects/figma-code-connect/AGENTS.md). The next release publishes the changed
  templates; whatever Figma lacks is left out of the snippet and reaches design as a design line with that release.
- **A property in the library:** Dev Mode shows it once the library is published; nothing to do. A new or recreated
  component set or icon needs a record of its own, which the next release publishes, or a dispatch with `publish` before
  it.
- **Records a designer edited in Figma's UI:** dispatch the workflow with `publish`.
- **The snapshots** render from a pull built from component-meta and a fixed version, so neither a library change nor a
  release moves them; a code change does. Review the snapshot diff before committing it.

## Testing against another file

Dev Mode shows Code Connect only on components published to a library, and a Figma branch cannot publish, so a branch
tests only the MCP server. Testing in Dev Mode before a merge needs a published duplicate of the library in a private
team, which keeps every node id; the test copy is one. To point one generation at another file with the same node ids:

```
FIGMA_PUBLISH_FILE_URL=https://www.figma.com/design/<key>/<name> npm run figma:generate
```

It rewrites the `// url=` line of every template and the icon manifest; the pull still reads the configured library.
Records live per file key, so nothing published under another key touches the library.

## Vocabulary

| Term                 | Meaning                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Pull                 | The library's component sets, property definitions and icon node ids, read into memory for one run. Stored nowhere             |
| Label                | A Dev Mode code tab: `Web Components`, `React`, `Angular`, `Vue`, one `figma*.config.json` each                                |
| Template             | A generated `*.figma.ts`, one per component and label. Never edited by hand, never committed                                   |
| Record               | What Figma stores after a publish, one per component node and label; Dev Mode and the MCP server show its output               |
| Design line          | A `design:` line from `figma:generate`: an instruction only design can carry out in Figma, naming the property and its type    |
| Accepted gap         | `figma/accepted-gaps.json`: per PDS tag, the differences accepted as missing. It silences design lines and changes no template |
| Accepted-gap cleanup | An accepted gap Figma made obsolete. Generation prunes and prints it; a pull request's dry run warns until it is removed       |
| Refused              | A record Figma would not render or take, in the dry run or after the upload. Its previous version stays live                   |
