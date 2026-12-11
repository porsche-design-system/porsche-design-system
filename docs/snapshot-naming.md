# Snapshot naming

Every VRT screenshot and every Playwright text snapshot in this repository is named by one convention. This document is
the only place that writes it out.

## Screenshots

```text
<subject>--<viewport>[-<mode>][-<state>][-<scheme>][-<direction>][-<fontScale>]--<project>.png
```

**A screenshot name splits on `--` into exactly three pieces: what the picture shows, how it was taken, and the
browser.**

| Part        | Values                                                 | Rule                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `subject`   | lowercase words joined by single dashes                | What the picture shows, without `p-`. A variant of a page is part of the subject: `typography-latin`, `carousel-touch`, `patterns-feedback-dialog-dialog-open`. Never contains `--`. |
| `viewport`  | a width in pixels, or `desktop` / `mobile` in examples | Always present.                                                                                                                                                                      |
| `mode`      | `hcm`                                                  |                                                                                                                                                                                      |
| `state`     | `hover`, `focus`                                       |                                                                                                                                                                                      |
| `scheme`    | `light`, `dark`                                        | Written only when the test sets a scheme. No `scheme-` or `theme-` prefix.                                                                                                           |
| `direction` | `rtl`                                                  |                                                                                                                                                                                      |
| `fontScale` | `fs200`                                                |                                                                                                                                                                                      |
| `project`   | `chrome`, `safari`                                     | Added by the snapshot path template, not by the spec.                                                                                                                                |

The optional parts appear in exactly this order.

## Text snapshots

ARIA-tree snapshots and default-DOM snapshots have no viewport and no project:

```text
<subject>-<index>.aria.yml
<subject>.txt
```

Neither starts with `p-`. An ARIA-tree name starts with the components-js page it was taken on, such as `flyout-1`, and
always ends in an index, which counts the `a11ytree-snapshot-test` elements of that page from `0`. A default-DOM name is
the component tag without `p-` and never has an index.

## Examples

| Folder                                                                                                                                                      | Example                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [`packages/components-js/tests/vrt/specs/__screenshots__`](../packages/components-js/tests/vrt/specs/__screenshots__)                                       | `button-pure--1000-hcm-hover-dark--chrome.png`                |
| [`packages/components-react/projects/nextjs/tests/vrt/specs/__screenshots__`](../packages/components-react/projects/nextjs/tests/vrt/specs/__screenshots__) | `accordion--480--chrome.png`                                  |
| [`packages/examples/projects/pages/tests/vrt/specs/__screenshots__`](../packages/examples/projects/pages/tests/vrt/specs/__screenshots__), initial state    | `patterns-header-overlay--mobile--safari.png`                 |
| [`packages/examples/projects/pages/tests/vrt/specs/__screenshots__`](../packages/examples/projects/pages/tests/vrt/specs/__screenshots__), reached state    | `patterns-header-overlay-drilldown-open--desktop--chrome.png` |
| [`packages/storefront/tests/vrt/specs/__screenshots__`](../packages/storefront/tests/vrt/specs/__screenshots__)                                             | `markdown--1000-dark--chrome.png`                             |
| [`packages/styles/tests/vrt/specs/__screenshots__`](../packages/styles/tests/vrt/specs/__screenshots__)                                                     | `blur--1000-light--chrome.png`                                |
| [`packages/components-js/tests/a11y/specs/a11ytree/__snapshots__`](../packages/components-js/tests/a11y/specs/a11ytree/__snapshots__)                       | `accordion-1.aria.yml`                                        |
| [`packages/components-js/tests/e2e/specs/default-dom.e2e.ts-snapshots`](../packages/components-js/tests/e2e/specs/default-dom.e2e.ts-snapshots)             | `accordion.txt`                                               |

## How the name is built and checked

A VRT spec builds the name with `screenshotName()` from `@porsche-design-system/testing`. It takes the parts by name,
writes them in the order above and returns the name without the project. No spec writes a `--` or the order itself. See
"Screenshot names" in [`packages/shared/projects/testing/AGENTS.md`](../packages/shared/projects/testing/AGENTS.md).

The project and the folder come from `vrtSnapshotPathTemplate()`, the snapshot path template of every VRT config. It
appends `--` and the Playwright project name, or a fixed engine where the project name is not `chrome` or `safari`.

**`snapshotFileNames.spec.ts` fails when a tracked file in one of the folders above breaks the convention.** It lives in
`packages/shared/projects/testing/tests/unit/specs/`, runs with
`npm run test:unit --workspace=@porsche-design-system/testing`, and lists every offending name. It checks names only,
not whether a spec still writes the file.
