# AGENTS.md — Docs Components

> This file provides context for AI coding assistants working in `packages/shared/projects/docs-components/`. See the
> root [`AGENTS.md`](../../../../AGENTS.md) for project-wide guidance, and "Markdown for agents" in
> [`packages/storefront/AGENTS.md`](../../../storefront/AGENTS.md) for the output the Storefront builds with it.

## Overview

`@porsche-design-system/docs-components` (private) renders MDX to Markdown, so every Storefront page gets a `.md` next
to its HTML. It runs the MDX in Node against a Markdown JSX runtime of its own, so expressions, imports and composed MDX
resolve exactly as they do in the Storefront. It holds no React, no wrapper and no Storefront logic.

```text
src/
├── aliases.mjs            # every component by its path, and the aliases to its React implementation
├── components/            # per component: its contract and Markdown implementation
├── mdx-options.mjs        # the remark plugins every MDX file is compiled with, by Next and by the Markdown build
├── remark-components.mjs  # the rule that MDX imports its components from this package
└── renderer/
    ├── jsx-runtime.ts     # describes the element tree, calls nothing (jsx-dev-runtime.ts: its entry for the hook)
    ├── define.ts          # defineMarkdownComponent, the render context
    ├── render.ts          # element tree → hast → mdast → Markdown
    ├── frontmatter.ts     # the YAML frontmatter of a file
    ├── mdx.ts             # imports and renders one MDX file
    ├── pages.ts           # collects pages and their kinds, checks their links, rewrites them with the output's resolver
    ├── hooks.mjs          # Node hook that compiles .mdx against the Markdown runtime
    ├── register.mjs       # registers the hook, after tsx
    └── index.ts           # what the Markdown build uses (`./markdown`)
```

It exports its source; nothing is built. Node runs it with `tsx`.

## Components

Every component MDX uses has a folder in `src/components/<topic>/<Name>/`, with the same path as its React
implementation in `packages/storefront/src/components/mdx/`. The folder holds its contract and its Markdown
implementation: the props, typed and documented for authors, and `defineMarkdownComponent(name, render)`. MDX imports it
as `@porsche-design-system/docs-components/<topic>/<Name>`:

- **Node** resolves that to this package, the Markdown implementation.
- **The Storefront** aliases it to its React implementation (`getReactAliases` from `./aliases`, in `next.config.ts` and
  the Storefront's Vitest config), typed against the contract with `ReactComponentOf<typeof <Name>>`.

Every contract has its Markdown implementation: a component that has no counterpart in Markdown writes nothing (`Flag`,
`Pangram`, `FrameworkTabs`) and says so in its JSDoc.

Values both implementations need, such as the texts of `Pangram`, go into `data.ts` next to the contract, exported as
`<topic>/<Name>/data`. The React implementation imports only types from `<topic>/<Name>`, because Next aliases that path
to the React implementation itself.

Keep everything the Storefront needs to render (state, links, StackBlitz, styling) out of this package; it belongs to
the React implementation. Props that only one target uses are fine in the contract, e.g. `state` of `Notification`.

## Commands

```bash
npm run test:unit:docs-components                                        # typecheck of src and tests, then the specs
npm run typecheck --workspace=@porsche-design-system/docs-components     # also part of root typecheck:all
```

Running MDX through it needs the hook, registered after `tsx`:

```bash
node --import tsx --import @porsche-design-system/docs-components/register <script>
```

## Rules

- **Components come from this package:** `remark-components.mjs`, one of the plugins of `mdx-options.mjs`, fails the
  compilation of an MDX file, in Next and in the Markdown build, that renders a component not imported from
  `@porsche-design-system/docs-components/<topic>/<Name>`. Composed MDX may come from anywhere: a default import of an
  `.mdx` file or a fragment of a data module (`<buttonMeta.introduction />`).
- **A component renders, it holds no documentation:** what a page documents lives in the package it documents or in the
  Storefront, and the page imports it and passes it as a prop: `<Example example={…} />`,
  `<PartialDocs partial={getPartialDocs(…)} />`. Only the data of the meta packages (component meta, tokens, styles) is
  read by the components that format it.
- **Strict by design:** an MDX file may only render the HTML elements MDX emits for Markdown syntax, plus `div` and
  `span`, components created with `defineMarkdownComponent` and composed MDX. Anything else throws with the file and
  line. Don't loosen this to make a page pass; give the component a Markdown implementation.
- **Markdown implementations return mdast**, never Markdown strings, so nesting and escaping stay structural, and emit
  links with Storefront routes (`/components/button/usage#do`), never finished URLs. Each output resolves routes through
  its map once every page is known.
- **Text joins the text around it:** a component that returns only `text` nodes, such as `FrameworkSkill`, can stand in
  a sentence and in an element that only holds text: `<code>/<FrameworkSkill /></code>` is one inline code.
- **A heading within a component is a `subheading`:** a component can't know the level of the heading it stands under,
  so it writes its headings with `subheading(children)` and the renderer sets their level, one below the heading before
  them (`ContentTabs`, `ComponentApi`, the alternatives of `PartialDocs`). A heading the table of contents of the page
  names has its level: `## Integration examples`.
- **Links are checked on the output:** `resolveLinks` fails for a route that doesn't exist, a file the site doesn't
  serve (`SiteOptions.files`), an anchor that isn't a heading of its target where the target has Markdown, and a
  relative path. Routes and files are written from the root; a path with a file extension is a file.
- **Rendering depends only on the framework and the version described** (`MarkdownContext`): no global state, no
  knowledge of where the Markdown will be read.
- **A component without a counterpart in Markdown writes nothing** and says so in its JSDoc (`Flag`, `Pangram`, a
  `ComponentStory` without its code). Text of a page that only makes sense on the Storefront is wrapped in
  `StorefrontOnly` in the MDX.
- **Structure belongs to the output, content to the component:** an MDX file is written as it is. A component whose
  content is a file of its own in Markdown brings it along as a document (`attach` of the render context) and links it
  with the URL that returns, never with a path: the code of a pattern or template
  (`components/examples/pageExample.ts`). Each output places every `PageDocumentKind` in its map and resolves the links
  to it; a new kind is added to that type, so the map of every output has to name it.
- **Pages written for one framework** get it from their source (`PageSource.framework`, set from the sitemap), never
  from an export of the MDX file.
- **Whether a page differs per framework is derived, not declared:** `collectPages` renders every other page for each
  framework and compares the results, before the links are resolved. The same, and it is one file; different anywhere,
  and it is a file per framework with an index of them. One `<FrameworkSkill />` is enough.
- **Long content stays out of tables:** a table is padded to its widest cell, so one long cell widens every row.
  `ComponentApi` lists a union of more than 30 values below its table, and `ComponentOverview` is a list.
- **The hook only compiles `.mdx`** and relies on Node's `module.register`, which sees `import` only. Code that imports
  MDX must therefore be an ES module (`"type": "module"`).

## Tests

`tests/unit/specs/mdx.spec.ts` renders the fixtures in a Node process of its own with the hook
(`tests/unit/fixtures/render.ts`), the way the Storefront's Markdown build does. `render.spec.ts` tests the renderer,
`pages.spec.ts` the pages, their kinds and the link resolution, `components.spec.ts` every Markdown implementation.
