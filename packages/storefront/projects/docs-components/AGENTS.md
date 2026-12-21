# AGENTS.md — Docs Components

> This file provides context for AI coding assistants working in `packages/storefront/projects/docs-components/`. See
> the root [`AGENTS.md`](../../../../AGENTS.md) for project-wide guidance, and "Markdown for agents" in
> [`packages/storefront/AGENTS.md`](../../AGENTS.md) for the output the Storefront builds with it.

## Overview

`@porsche-design-system/docs-components` (private) holds every component MDX uses, in React and in Markdown, and renders
MDX to Markdown, so every Storefront page gets a `.md` next to its HTML. It runs the MDX in Node against a Markdown JSX
runtime of its own, so expressions, imports and composed MDX resolve exactly as they do in the Storefront.

It is a project of the Storefront because the React implementations are Storefront code: they use its links, its state
and its StackBlitz setup (`@/…`). The renderer and the Markdown implementations hold no React, no wrapper and no
Storefront logic, and load before the wrappers are built.

```text
src/
├── components/            # per component: its contract, its Markdown and its React implementation
│   ├── README.md          # the inventory: what each component is for, in both outputs
│   ├── <topic>/<Name>/    # <Name>.contract.ts, <Name>.md.ts, <Name>.tsx and the modules only it uses
│   └── elements/          # what Markdown syntax renders to in React (`./elements`)
├── react.ts               # ReactProps: the props of a contract as a React implementation takes them
├── mdx-options.mjs        # the remark plugins every MDX file is compiled with, by Next and by the Markdown build
├── remark-components.mjs  # the rule that MDX imports its components from this package
└── renderer/
    ├── jsx-runtime.ts     # describes the element tree, calls nothing (jsx-dev-runtime.ts: its entry for the hook)
    ├── define.ts          # defineMarkdownComponent, the render context
    ├── render.ts          # element tree → hast → mdast → Markdown
    ├── frontmatter.ts     # the YAML frontmatter of a file
    ├── mdx.ts             # imports and renders one MDX file
    ├── pages.ts           # renders pages per framework, checks their links, rewrites them with the output's resolver
    ├── output.ts          # an output: its definition, the files it resolves to, its description
    ├── hooks.mjs          # Node hook that compiles .mdx against the Markdown runtime and sets the `markdown` condition
    ├── register.mjs       # registers the hook, after tsx
    └── index.ts           # what the Markdown build uses (`./markdown`)
```

It exports its source; nothing is built. Node runs the Markdown side with `tsx`, and the Storefront compiles the React
side (`transpilePackages` in its `next.config.ts`).

## Components

Every component MDX uses has a folder in `src/components/<topic>/<Name>/` with up to three modules of its name:

| Module               | Holds                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `<Name>.contract.ts` | The props, typed and documented for authors, and the values both implementations need, such as the texts of `Pangram`. A component without either has no contract. |
| `<Name>.md.ts`       | The Markdown implementation: `defineMarkdownComponent<NotificationProps>(name, render)`.                                                                           |
| `<Name>.tsx`         | The React implementation, which takes `ReactProps<NotificationProps>`: the props of the contract, with content as React nodes.                                     |

MDX imports it as `@porsche-design-system/docs-components/<topic>/<Name>`, and the `exports` of the package resolve that
per output, with an entry per topic:

- **The Storefront** (Next, Vitest, TypeScript) gets `<Name>.tsx`, the default.
- **A Markdown build** gets `<Name>.md.ts`, under the `markdown` condition. The Node hook (`./register`) sets it for
  every import, so registering the hook is all a Markdown build needs. The framework examples
  (`@porsche-design-system/examples-framework`) export their modules without a preview under the same condition.

`<topic>/<Name>/contract` is the contract, for code that builds the props of a component, such as the Storefront's
`getPartialDocs` (`src/models/partials.ts`).

- **Both implementations export the same components,** and the React module exports nothing else, because MDX gets
  whatever the module of its output exports.
- **A module the Markdown build loads is named `*.md.ts` or `*.contract.ts`,** the helpers of a topic included
  (`reference/metaTable.md.ts`, `examples/examples.contract.ts`). It imports neither React, a wrapper nor the Storefront
  (`@/…`). A contract imports neither implementation, only other contracts, so both sides load it. Every other module is
  React.
- **React may need more than the contract describes,** e.g. a typed route where the contract takes a string. It names
  those props as the second argument, `ReactProps<FrameworkLinkProps, FrameworkLinkReactProps>`, which have to fit the
  contract, so the values a page passes satisfy both implementations.
- **Every contract has its Markdown implementation:** a component that has no counterpart in Markdown writes nothing
  (`Flag`, `Pangram`, `FrameworkTabs`) and says so in its JSDoc.
- **What the Storefront needs to render stays in the React implementation:** state, links, StackBlitz, styling. Props
  that only one output uses are fine in the contract, e.g. `state` of `Notification`.
- **A new topic needs its two entries in `exports`:** the name of a component has to be the whole match of the pattern,
  so one pattern can't span the topics.
- **Only the React modules carry Tailwind classes.** The Storefront scans its projects for classes, so its `globals.css`
  leaves the Markdown side and the tests out (`@source not`).

## Commands

```bash
npm run test:unit:docs-components                                        # typecheck of the Markdown side and the tests, then the specs
npm run typecheck --workspace=@porsche-design-system/docs-components     # both sides; part of the Storefront's typecheck and build
```

`typecheck:markdown` (`tsconfig.json`) checks the modules the Markdown build loads, without React. `typecheck:react`
(`tsconfig.react.json`) checks everything else with the Storefront's config, so it needs the built wrappers. It names
the types of Node and Next itself, because `next-env.d.ts`, which names them for the Storefront, only exists once Next
has run. `next build` does not check the React implementations, because TypeScript can't see the imports of MDX; the
Storefront's `build` runs the typecheck first.

Running MDX through it needs the hook, registered after `tsx`:

```bash
node --import tsx --import @porsche-design-system/docs-components/register <script>
```

## Rules

- **Components come from this package:** `remark-components.mjs`, one of the plugins of `mdx-options.mjs`, fails the
  compilation of an MDX file, in Next and in the Markdown build, that renders a component not imported from
  `@porsche-design-system/docs-components/<topic>/<Name>`. Composed MDX may come from anywhere: a default import of an
  `.mdx` file (`<AccessibilityOverview />`) or a member of a module (`<data.fragment />`).
- **A component renders, it holds no documentation:** what a page documents lives in the package it documents or in the
  Storefront, and the page imports it and passes it as a prop: `<Example example={…} />`,
  `<PartialDocs partial={getPartialDocs(…)} />`. Only the data of the meta packages (component meta, tokens, styles) is
  read by the components that format it.
- **Strict by design:** an MDX file may only render the HTML elements MDX emits for Markdown syntax, plus `div` and
  `span`, components created with `defineMarkdownComponent` and composed MDX. Anything else throws with the file and
  line. Don't loosen this to make a page pass; give the component a Markdown implementation.
- **Markdown implementations return mdast**, never Markdown strings, so nesting and escaping stay structural, and emit
  links with Storefront routes (`/components/button/usage#do`), never finished URLs. Each output resolves routes through
  the `links` of its definition once every page is known.
- **Text joins the text around it:** a component that returns only `text` nodes, such as `FrameworkSkill`, can stand in
  a sentence and in an element that only holds text: `<code>/<FrameworkSkill /></code>` is one inline code.
- **A heading within a component is a `subheading`:** a component can't know the level of the heading it stands under,
  so it writes its headings with `subheading(children)` and the renderer sets their level, one below the heading before
  them (`ContentTabs`, `ComponentApi`, the alternatives of `PartialDocs`). A heading the table of contents of the page
  names has its level: `## Integration examples`.
- **Links are checked on the output:** `resolveLinks` fails for a route that doesn't exist, a file the site doesn't
  serve (`SiteOptions.files`), an anchor that isn't a heading of its target where the target has Markdown, and a
  relative path. Routes and files are written from the root; a path with a file extension is a file.
- **Rendering depends only on the framework, the version described and the kinds of examples the output writes as
  files** (`MarkdownOptions`): no global state, and no knowledge of where a file is written or how it is linked.
- **A component without a counterpart in Markdown writes nothing** and says so in its JSDoc (`Flag`, `Pangram`, a
  `ComponentStory` without its code). Text of a page that only makes sense on the Storefront is wrapped in
  `StorefrontOnly` in the MDX, and content for the Markdown alone in `MarkdownOnly`.
- **Structure belongs to the output, content to the component:** an MDX file is written as it is, and an output states
  what it places differently in its definition (`OutputDefinition` in `renderer/output.ts`): the pages it leaves out,
  links elsewhere or adds, the path of a page and how its files link. `resolveOutput` turns the definition and the pages
  of the site into the files of the output, and `describeOutput` writes them as a text to read and to snapshot. No
  component and no step of the rendering decides where something is written.
- **A link to another file is written by the output, with the file that holds it:** `links.file(path, from)`. An output
  on the web ignores `from` and writes a URL; one that is read without the web, such as a skill, writes the path
  relative to `from`.
- **An output lists its pages in its index:** `index` of the definition names where it is written (`llms.txt`,
  `SKILL.md`), and `Output.index` is what it lists: the pages by category and sitemap page, in the order of the site, a
  page published elsewhere in its place. How a line reads is up to what writes the output. `index.introduction` names
  MDX the index starts with, such as the instructions of a skill: it is rendered like a page, with the links of the
  output written from the index, but is no page of the output, and it is one file, for every framework the same.
- **An example is a file of its own where the output says so:** the definition names the kinds of examples it writes as
  files, with where each goes (`examples`). A component asks the render context for the file of the example it shows
  (`exampleFile`), links it with the URL that returns, never with a path, and writes the example inline when there is
  none. The code of a pattern or template is too long to be inline, so `components/examples/pageExample.md.ts` fails in
  an output that names no file for it.
- **The framework is a parameter of the rendering, not a kind of page:** an output names the frameworks it is written
  for, and `collectPages` renders every page for each of them and compares the results, before the links are resolved.
  The same, and it is one file; different anywhere (`Page.differs`), and it is a file per framework with an index of
  them. One `<FrameworkSkill />` is enough. In an output for one framework, every page is one file.
- **Pages written for one framework** get it from their source (`PageSource.framework`, set from the sitemap), never
  from an export of the MDX file. They are rendered for that framework alone, and left out of an output that is not
  written for it.
- **Long content stays out of tables:** a table is padded to its widest cell, so one long cell widens every row.
  `ComponentApi` lists a union of more than 30 values below its table, and `ComponentOverview` is a list.
- **The hook compiles `.mdx` and adds the `markdown` condition to every import, nothing else.** It relies on Node's
  `module.register`, which sees `import` only. Code that imports MDX must therefore be an ES module
  (`"type": "module"`).

## Tests

`tests/unit/specs/mdx.spec.ts` renders the fixtures in a Node process of its own with the hook
(`tests/unit/fixtures/render.ts`), the way the Storefront's Markdown build does. `output.spec.ts` resolves the
definitions of `tests/unit/fixtures/output.ts` the same way: what an output selects, where it writes it and how it
links. `render.spec.ts` tests the renderer, `pages.spec.ts` the pages and the link resolution, `components.spec.ts`
every Markdown implementation.

The React implementations are tested by the Storefront, which has the DOM and the `@/…` alias they need
(`FrameworkContent.spec.tsx`, `FrameworkTabs.spec.tsx`). Its `mdxComponents.spec.ts` checks the folders: both
implementations with the same exports, their props from the contract, no React on the Markdown side, the inventory and
the Storefront dependencies.
