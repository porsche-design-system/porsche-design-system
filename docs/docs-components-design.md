# Design: Markdown for every Storefront page

> **Status:** agreed, implemented in a stack of pull requests starting with #4777, merged together. Tracked in #4142,
> umbrella #4771. The knowledge skills keep their own pipeline until a pull request of their own moves them over (see
> [Later](#later)).

## Summary

The Storefront's MDX is the one source for the HTML pages people read and the Markdown agents read. Every Storefront
page gets a `.md` file next to its HTML, and `llms.txt` lists them.

Both outputs run the same MDX. Next renders it to React. The Markdown build compiles it with `@mdx-js/mdx` against a
Markdown JSX runtime and runs it in Node, so expressions, imported values and composed MDX resolve exactly as they do in
the Storefront. Every component MDX uses has a React and a Markdown implementation, and anything without a Markdown
implementation fails the build.

The skill generator's current pipeline parses MDX without running it, so it silently drops every JSX component it does
not know and every `{expression}`: the getting-started pages lose their whole dependency list. This design replaces that
lossy path for the Storefront now and for the skills later.

## Decisions

| Topic           | Decision                                                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Scope           | Every Storefront page gets Markdown, in a stack of pull requests merged together. The skills move over later.                                                                                                                        |
| Package         | `packages/shared/projects/docs-components`: the engine, and per component its contract and Markdown implementation.                                                                                                                  |
| React side      | The Storefront owns every React implementation. Next aliases each component of the package to it.                                                                                                                                    |
| Imports         | All MDX, wherever it lives, imports components only from `@porsche-design-system/docs-components`. A remark plugin enforces it.                                                                                                      |
| Module format   | The Storefront and the stories and framework examples are ES modules, so every `.mdx` import goes through the Markdown build's hook.                                                                                                 |
| Example modules | The framework examples (`@porsche-design-system/examples-framework`) have a `markdown` export condition: the example's data and description, without its React preview.                                                              |
| Frameworks      | The four values of the Storefront's framework switch: `vanilla-js`, `angular`, `react`, `vue`. A sitemap page names the framework it is written for.                                                                                 |
| Links           | Storefront routes in MDX, resolved per output. Root-relative paths for files in `public/`. Absolute URLs in the output. One link check on the output.                                                                                |
| Output          | A Markdown file next to every HTML page, mirroring it, frontmatter and a table of contents, an `llms.txt` listing the sitemap pages and their tabs, `<link rel="alternate">` in every HTML page. The skills will use the same files. |
| Serving         | `.md` as `text/markdown; charset=utf-8`, `.txt` as `text/plain; charset=utf-8`.                                                                                                                                                      |
| Tests           | Every file the Markdown build writes is snapshotted and kept under a size budget.                                                                                                                                                    |

## Architecture

```
 Sources (written once)               Core (docs-components)                       Outputs
 ──────────────────────               ──────────────────────                       ──────────────────────────────
 MDX pages and fragments    ──┐       contracts + Markdown implementations          Storefront HTML (Next, React)
 (Storefront, examples,       ├──▶    1. collect → page manifest            ──▶     React implementations of the
 later other packages)        │       2. render  → mdast per page × framework        Storefront, by alias
 structured meta (component   │       3. resolve → links per output          ──▶    Storefront Markdown (dist/)
 meta, tokens, styles,      ──┘       4. check   → routes, anchors, files            <route>.md, <route>.<fw>.md,
 examples catalogue)                                                                 llms.txt
                                                                                     Skills (their own pull request)
```

| Package                                     | Holds                                                                                                                                                                                                                    |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `shared/projects/docs-components` (private) | The Markdown JSX runtime, the renderer, the Node hook, collecting pages, the link check and the frontmatter; per component its contract and Markdown implementation. No React, no wrapper, no Next, no Storefront logic. |
| `storefront`                                | The React implementations (`src/components/mdx/`), the alias that wires them in, the sitemap, the Markdown build (`build:markdown`).                                                                                     |
| `examples`                                  | The example descriptions (`example.mdx`), which import their components from `docs-components`, and the data-only example modules.                                                                                       |

**Why `shared/projects`:** examples, the Storefront and later the skills import the package. Under `storefront/` it
would make examples depend on the last package of the build order, and the Storefront already depends on the skills.
Under `shared/projects` it is a workspace of its own, like `story-generator`, so `shared` itself gets no MDX or mdast
dependencies. It exports its source; the Markdown build runs it with `tsx`, and Next only resolves its component paths
to the React implementations.

## Components

Each component has three parts:

| Part                    | Where                                            | What                                                                          |
| ----------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- |
| Contract                | `docs-components/src/components/<topic>/<Name>/` | The name and the typed props, with the JSDoc authors see.                     |
| Markdown implementation | the same folder, its module's export             | Renders the props to mdast, formatting its data itself (tables, code, lists). |
| React implementation    | `storefront/src/components/mdx/<topic>/<Name>/`  | Renders the props in the Storefront, with whatever Storefront logic it needs. |

- **MDX imports the package:**
  `import { Notification } from '@porsche-design-system/docs-components/content/Notification';`. Node resolves that to
  the Markdown implementation, the package's own export, so the Markdown build needs no resolve hook and never loads
  React.
- **Next resolves it to the React implementation** through `turbopack.resolveAlias`, one entry per component, generated
  from the package's component folders. The Storefront's unit tests get the same aliases.
- **Parity is checked:** each React implementation is typed against its contract
  (`ReactComponentOf<typeof Notification>`), so the typecheck fails when their props drift apart, and a test fails for a
  contract without a React implementation or the other way round.
- **No Storefront logic in the package.** Server Components can't read React context, so injecting Storefront state into
  the package's React code would only work for client components. Keeping the React side in the Storefront keeps the
  selected framework, the color scheme, `DocsLink`, StackBlitz and the playgrounds where they are.
- **Data components format themselves:** the Markdown implementation of `ComponentApi`, `TokensTable`, `StylesTable` and
  the like renders its data to mdast. The skills keep their own formatters until they move over.

### Strictness

- **Imports:** a remark plugin in the shared MDX options (`docs-components/mdx-options`) fails the compilation of an MDX
  file that renders a component not imported from `@porsche-design-system/docs-components`. Composed MDX and data may
  come from anywhere. The plugin runs in Next and in the Markdown build, for every MDX file in every package; Biome
  can't parse MDX.
- **Components:** the Markdown runtime throws `Unregistered component "<name>"`, with the file and line, for any
  function component that is neither a Markdown implementation nor compiled MDX.
- **HTML elements:** allowed are the elements MDX emits for Markdown syntax (headings, `p`, lists, `blockquote`,
  `pre`/`code`, `a`, `img`, `strong`/`em`/`del`, `br`, `hr`, tables) plus `div` and `span` as plain containers. Anything
  else, such as `input` or `button`, throws.
- **Raw PDS components** (`PTag`, `PButton`, …) are not allowed in MDX. Each use gets a semantic component.

## Module format and loading

The Markdown build runs Node with `tsx`, a hook that compiles `.mdx`, and the `markdown` condition:

```sh
node --conditions=markdown --import tsx --import @porsche-design-system/docs-components/register scripts/buildMarkdown.ts
```

- **ES modules:** the hook is registered with `module.register`, which only sees `import`. Packages without a `"type"`
  field are CommonJS, so `tsx` turned the `.mdx` imports of `*.meta.ts` files and of the generated example modules into
  `require` calls that Node parsed as JavaScript. The Storefront, `examples/projects/stories` and
  `examples/projects/framework` are ES modules for that reason.
- **Example modules:** a page imports an example as a module (`@porsche-design-system/examples/components/button/form`)
  and passes it to `<Example>`. For a framework example that module holds its React preview, which loads the wrapper.
  The framework examples project exports a second module per example under the `markdown` condition: the catalogue entry
  and the description, without the preview. Stories, accessibility examples, patterns and templates load no React
  anyway. Next and the editor resolve the default as before.
- **One set of MDX options** (`docs-components/mdx-options`) for Next and the hook, so both outputs parse a page the
  same way.

## Frameworks

The Storefront's selected framework is reader state (saved in `localStorage`), and a global switch will set it for every
page. Static Markdown can't know it, so it is written for every framework instead. Its variants are exactly the switch's
values, `shared`'s `Framework`: `vanilla-js`, `angular`, `react` and `vue`, so "Copy as Markdown" and the alternate
links map one to one. The switch stays client state; a framework in the URL would split every HTML page too.

| Kind        | Detected by                                             | Files                                                          |
| ----------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| Specific    | `framework` on its sitemap page, inherited by every tab | `<route>.md`                                                   |
| Independent | renders the same for every framework                    | `<route>.md`                                                   |
| Switchable  | renders differently                                     | `<route>.<framework>.md` each, and `<route>.md` as their index |

- **Specific pages** are the tabs of the framework pages in Developing. Astro declares `vanilla-js`; Next.js and React
  Router declare `react`.
- **Detection by comparison:** every other page is rendered for each framework and the results are compared, so nothing
  else declares anything. A page is compiled once; a further render costs about 1.6 ms.
- **The index of a switchable page** lists its variants, so an agent that guesses `<route>.md` from the HTML URL never
  gets code for the wrong framework.
- Framework-aware components read the framework from the render context in Markdown, and from the Storefront's framework
  state in React. In Markdown they write what the framework being written has: `FrameworkCodeBlock` its code,
  `FrameworkLink` its link, and `FrameworkName`, `FrameworkPackage` and `FrameworkSkill` its text, which joins the text
  around it, also in inline code. `FrameworkTabs`, the selector, writes nothing.

## Output

The Markdown mirrors the Storefront: one file per HTML page, from the same MDX, so the two cannot drift apart and no
second structure has to be maintained. This follows the [`llms.txt` proposal](https://llmstxt.org/), a clean Markdown
version of each page next to it and a small index linking them, which is what documentation platforms such as Mintlify
generate too.

```
dist/
├── llms.txt                                  categories → sitemap pages
├── components/select/api.md                  a tab, the same for every framework
├── components/select/examples.md             a tab that differs per framework: the index of its variants
├── components/select/examples.react.md       the tab for one framework, its examples inline
├── patterns/forms.md                         a page without tabs, linking the code of its patterns
├── examples/patterns/forms/booking.md        the code of a pattern, next to its built page
└── developing/react/getting-started.md       a tab written for one framework
```

- **Tab files:** one per HTML page, at its route, with framework variants where the tab differs per framework. A page
  without tabs is its own tab file. Examples are part of the tab that shows them, as in HTML: their description and
  their code. A component's examples tab is 1–3 KB per framework for most components and about 31,000 characters for the
  largest, Icon. The configurator of a component is the code of its default example and a link to its API, which lists
  what the controls of the configurator set. Its accessibility examples, an anti-pattern and its recommendation each,
  are resolved by the page (`getAccessibilityExamples`) and passed to the component, like every example.
- **Documents a page brings along:** by default an MDX file is written as it is. Where content a page shows is a file of
  its own in Markdown, the component that renders it says so: it brings the content along as a document of a kind
  (`attach`) and links it by its identity, never by a path. Where a document is written and how it is linked is up to
  each output: its map names every kind with its place (`DOCUMENT_FILES` in the Storefront's `markdownMap.ts`), or the
  typecheck fails. So every document a page brings along is one entry of that map, and the skills place the same
  documents through a map of their own.
- **The code of patterns and templates** is the one kind so far (`example-code`): a file per pattern and template, next
  to its built page, `examples/patterns/header/overlay.md` for `examples/patterns/header/overlay/index.html`. It holds
  the files the Storefront shows of its project, `index.html`, `style.css` and `main.js`, complete, with its media as
  absolute URLs, and links the pages that describe its setup, which the Storefront shows in StackBlitz only. The page
  that shows it keeps its description and links its built page, its code and its components, as the HTML page keeps the
  code behind a tab. Inline, the code of Forms has about 80,000 characters and that of Personalized Mailing 120,000,
  above what fetch tools pass on, and a rule by size would change a page's layout with its next example. The files are
  Markdown because fetch tools convert `text/html` to Markdown, which would strip the markup of a linked `index.html`.
- **No page indexes:** a sitemap page with tabs only redirects to its first tab in HTML, so it gets no file of its own,
  like any route that redirects. `llms.txt` names its tabs instead, and the table of contents at the top of each tab
  shows its sections. Tabs aren't combined into one file: fetch tools truncate large files or summarize them through a
  smaller model, so small targeted files serve agents reading the web best. Reading everything at once is left to a
  later `llms-full.txt`.
- **Alternatives the HTML shows as tabs** (`ContentTabs`, the ways to install a skill) follow each other, each under its
  label as a heading. A component can't know the level of the heading it stands under, so it writes a `subheading` and
  the renderer sets its level, one below the heading before it.
- **Tables keep their columns aligned,** padded to the widest cell, so one long cell widens every row: the icon names in
  a cell made the API of `p-icon` 34,000 characters, of which 27,000 were spaces. A component therefore keeps long
  content out of a table: `ComponentApi` lists a union of more than 30 values below its table, and `ComponentOverview`,
  a table of every component in the HTML, is a list with an item per component, 20,000 characters instead of 49,000.
- **Table of contents:** `TableOfContents`, which every page with two or more `##` sections has, renders its links in
  Markdown too, at the top of the page. An agent that reads only the first lines of a file, as agents commonly do, still
  sees what it covers
  ([Anthropic's skill authoring best practices](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/best-practices)
  ask for this in every reference file over 100 lines).
- **Frontmatter:** every file except `llms.txt`, whose format starts with its heading, begins with YAML frontmatter:

  ```yaml
  ---
  title: 'React: Getting Started - Developing' # the title of the HTML page, which names the category
  description: Start developing in React with the Porsche Design System.
  url: https://designsystem.porsche.com/v4/developing/react/getting-started/
  version: 4.12.0
  framework: react # the framework guides and framework variants
  ---
  ```

  An agent can filter files without reading them (`grep -r '^description:'`), check the version against the installed
  package, and find the canonical HTML page of a file it got without its URL.

- **Predictable paths:** `llms.txt` describes the paths once (`<route>.md`, `<page>/<tab>.md`, `<route>.<framework>.md`)
  and the frontmatter, so an agent can go straight to `components/select/api.md`.
- **Size budget:** fetch tools pass Markdown under 100,000 characters on as it is and truncate it above; between 50,000
  and 100,000 some route it through a summarizing model
  ([Agent-Friendly Documentation Spec](https://agentdocsspec.com/spec/web/page-size/)). `markdownOutput.spec.ts` fails
  for a file over 100,000 characters, and for one over 50,000 that isn't listed there with its reason. The pattern and
  template pages stay far below it, since their code is in files of its own; of those, only the two variants of
  Personalized Mailing exceed 50,000 characters, each one document.
- **`llms.txt`:** one section per sitemap category, headed by its description, and one line per sitemap page with its
  description, linking its first tab and naming its tabs by their keys, which are their paths, with those that differ
  per framework marked, so an agent knows where `<route>.<framework>.md` exists:
  ``- [Select](…/components/select/configurator.md): … Tabs: `configurator` (per framework), `examples` (per framework), `usage`, `accessibility`, `api`.``
  The documents a page brings along are linked on its line, `Code: [Header: Overlay](…)`, so an agent reaches the code
  of a pattern without reading its page; with 30 of them that adds about 3,000 characters. The tabs are listed per page,
  from the sitemap, so the list holds however tabs differ between pages. The header explains the paths once instead of
  listing every tab and variant. With 174 sitemap pages and 545 pages and tabs with Markdown it has about 46,500
  characters, below the size budget, and an agent reaches any tab in two fetches. `SKILL.md` needs the same shape, since
  a skill links its reference files directly. A last section, `Optional`, which the proposal keeps for what an agent can
  skip, lists the pages outside the sitemap (`OPTIONAL_PAGES`: the license and the accessibility statement). A page
  whose Markdown is published elsewhere keeps its place in the sitemap and links it there (`LINKED_PAGES`): the
  changelog, which agents need for upgrades, links its `CHANGELOG.md` on GitHub from News.
- **Alternate links:** every HTML page links its Markdown with `<link rel="alternate" type="text/markdown">`; a
  switchable page links its index and each variant, titled by framework. A page with tabs, which only redirects, links
  the Markdown of its first tab. Every page links `llms.txt` with `<link rel="describedby">`, also one without Markdown
  such as the home page, as the `llms.txt` proposal recommends.
- **Absolute URLs:** every link in the output but an anchor within the same file, and every entry of `llms.txt`, is
  absolute: the origin and the slug the build is deployed under (`https://designsystem.porsche.com/v4/…`). An agent that
  gets the text without its URL, through a fetch tool or pasted, can still follow it. Each build is deployed under
  exactly one slug, which is baked in.
- **The same files in the skills:** a knowledge skill holds the same files, limited to its framework. One render serves
  both; only the links differ, rewritten by each output's resolver: absolute URLs on the web, relative paths in a skill,
  which works offline and at the installed version. Its layout is decided in the skills' pull request, with agent evals
  comparing it with today's skill, which keeps each example in a file of its own. Should they show that separate example
  files matter, the build can place examples in files of their own without changing a page.
- **Not written:** the home page and the pages that only redirect; `llms.txt` is the entry point for agents. Nor a page
  or tab that opts out in the sitemap with `markdown: false`, because what it shows has no counterpart in Markdown: the
  Examples tabs of the styling solutions that hold nothing but previews. Nor the changelog, at about 270,000 characters
  too long for one file: `llms.txt` links its `CHANGELOG.md` on GitHub instead. Nor the output of a partial, which the
  HTML pages show below its usage: it holds hashed file names that change with every release, so a project generates it
  at build time and an agent must not copy it. The Markdown says so.
- **Explained on a page:** Markdown › Introduction, in the AI group of the navigation, tells people what `llms.txt` and
  the Markdown are, how their addresses are built and when to use them or the Agent Skills, and links `llms.txt`. A
  navigation entry that led to the file itself would drop a reader onto raw text.
- **Served** as `text/markdown; charset=utf-8` and `text/plain; charset=utf-8` (`.github/actions/s3-deploy`), because
  the pages contain non-ASCII characters.

## Links

Authors write one form per kind of target. Each output resolves it once every page is known.

| Target                         | Written as                                                                 | Storefront HTML                                  | Markdown                                                                                            |
| ------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| A page or a section            | `[Select API](/components/select/api#properties)`                          | `DocsLink` adds the base path and trailing slash | the tab file, or the variant of the framework being written; a route that redirects, where it leads |
| A file in `public/`            | `/assets/stackblitz-fork.png`                                              | the base path is added                           | the absolute URL of the file in the same deployment                                                 |
| A generated example page       | never by hand: components take it from the examples catalogue              | as a file                                        | as a file                                                                                           |
| A document a page brings along | never by hand: the component that brings it along links it by its identity | –                                                | where the map of the output places it                                                               |
| Anything else                  | `https://…`                                                                | unchanged                                        | unchanged                                                                                           |

- **Routes are the identity.** They come from the sitemap; TSX types them with `DocsHref`. A typed link object
  (`components.select.api`) would resolve the same way, but turn the Markdown links of MDX into JSX.
- **The Markdown's `DocsLink`** is one function in the Storefront, `markdownLinks`, over the sitemap and the rendered
  pages: a page with Markdown is linked at its `.md`, or at its variant for the framework being written where it differs
  per framework; a route that only redirects where it leads (`getLandingPath`); anything else at its HTML page. The
  valid routes are the sitemap's.
- **Files** used to be written relative (`assets/x.png`) and resolved through the `<base>` of the root layout, which
  React 19's image preloads, emitted before `<base>`, don't respect. Root-relative paths work without it.
- **A link check on the output:** the Markdown build fails for a link to a route that doesn't exist, an anchor that
  isn't a heading of its target (both outputs slug headings the GitHub way) or a file that isn't in `public/`. It covers
  links that components emit too.
- **And one on the source:** `tests/unit/specs/links.spec.ts` checks the MDX before anything is built. It has the
  authoring rules, route form, trailing slashes, root-relative files, unique headings and tables of contents, and it
  keeps checking routes, anchors and files: the plan was to give those up once every page has Markdown, but they also
  cover what the Markdown build never renders, the changelog, generated from `CHANGELOG.md` with the links its entries
  were written with, and the demo pages below `/-/`, and they fail without a build.
- **Components emit link nodes with routes,** never finished URLs, so their links are resolved and checked like any
  other.

## Testing

- **Engine:** the runtime and the renderer (HTML elements, fragments, composed MDX, unregistered components and elements
  throw), the hook, page collection and kinds, link resolution and the link check, against fixtures.
- **Components:** each Markdown implementation's output; the pairing of contracts and React implementations; the import
  rule.
- **Output:** every file the Markdown build writes is snapshotted (`markdownOutput.spec.ts`), about 1,300 files, so a
  change to a page or a component shows in the diff as agents read it. A test checks that every sitemap leaf has its
  files, and the size budget.
- **Storefront:** the e2e, VRT and accessibility tests must not change, which shows the React output is the same.

## Pull requests

A stack of pull requests, each based on the one before and reviewed on its own, merged together once the last is
approved, so the Storefront publishes its Markdown and `llms.txt` complete. Each commit builds and passes its tests on
its own.

1. **#4777, engine, output and Developing:** this design; the Storefront, the stories and the framework examples as ES
   modules; the engine in `shared/projects/docs-components`; component contracts, the alias to the Storefront's React
   implementations, the pairing test, MDX imports rewritten; the import rule; the `markdown` condition of the examples
   package; frameworks on sitemap pages; links; the output (tab files, variant indexes, frontmatter, tables of contents,
   `llms.txt`, alternate links, size budget); the UTF-8 charset in the deploy action; the getting-started guides and the
   rest of Developing.
2. **One pull request per area,** with its Markdown implementations and snapshots: Designing, Must Know, News, Help and
   the legal pages; partials, patterns and templates; tokens, stylesheets and the styling solutions; Skills and AG Grid;
   components.
3. **A review of the whole stack** and its fixes.
4. **Every page migrated:** the sitemap's `markdown` flag is gone, every page and tab of the sitemap is written but a
   page whose Markdown is published elsewhere, and a test checks every sitemap leaf but the changelog. No component is
   left with only a contract, so `declareMarkdownComponent` and its error are gone. `links.spec.ts` stays as it is (see
   [Links](#links)). The [open decisions](#open-decisions) are settled before the stack is merged.

## Open decisions

Three points were collected while the stack was built and gone through before its merge. What was decided:

1. [Where the Markdown differs in structure from the HTML](#where-the-markdown-differs-in-structure-from-the-html):
   stays as it is, and is taken up again with the refactoring of the knowledge skills, which need another structure of
   the same content anyway.
2. [What the Markdown writes for a preview without its code](#what-the-markdown-writes-for-a-preview-without-its-code):
   nothing, and a tab that holds nothing but previews is not written.
3. [How a page is split per framework](#how-a-page-is-split-per-framework): stays derived.

Each section keeps what was considered.

### Where the Markdown differs in structure from the HTML

**The rule so far:** an MDX file is written as it is, with the Markdown implementations of its components. Three things
differ in structure today, each defined in a place of its own:

| Difference                                                | Defined in                            | Example                                  |
| --------------------------------------------------------- | ------------------------------------- | ---------------------------------------- |
| A page outside the sitemap has Markdown                   | `OPTIONAL_PAGES` (`markdownPages.ts`) | The license, the accessibility statement |
| A sitemap page has no Markdown and is linked elsewhere    | `LINKED_PAGES` (`markdownPages.ts`)   | The changelog                            |
| Content a page shows is a file of its own, which it links | `DOCUMENT_FILES` (`markdownMap.ts`)   | The code of a pattern or template        |

The last one was decided with a single case, in the pull request of partials, patterns and templates. A component brings
the content along as a document of a kind and links it by its identity; the map of the output places every kind, checked
by the types. Content stays with the component, structure with the output.

**Decided:** documents and the map stay as they are, with their one kind. Whether the output rather than the component
decides that content is a file of its own (question 2), and whether the differences get one definition per output
(question 3), is decided with the refactoring of the knowledge skills: the skill is the second output, and its layout
shows what the mechanism has to carry.

**Why it was open:** one case is not enough to tell whether this carries every structural difference. The areas that
followed brought the cases below, and the skills will bring more. Collect them here as they come up, then decide once
for all of them.

**Questions to answer:**

1. Does every difference fit "a document a page brings along"? It does not cover content that is inline in one output
   and a file in another (the examples of a component, should the skill evals ask for files of their own), a page split
   into several files (the migration guide, should it grow past the limit of 100,000 characters), or pages that are
   merged, reordered or left out in one output.
2. Who decides that content is a file of its own: the component, as today, or the map of the output, so that the same
   content can be inline in one output and a file in another?
3. One definition per output? Today the differences sit in three constants of two modules. A single description of what
   an output places differently from the sitemap, a map of the differences rather than a second sitemap, would show them
   together, and the skill would get its own.
4. Are links by identity, resolved by each output, enough for every case, as they are for routes and documents?

**Cases collected since,** where the HTML shows something the Markdown has no counterpart for. They differ in content
rather than in structure, but ask the same question, what an output writes in that place:

- **A preview without its code** (`ComponentStory` with `showCodeBlock={false}`): a decision of its own,
  [below](#what-the-markdown-writes-for-a-preview-without-its-code).
- **The source of a stylesheet** (`StylesheetViewer`): the HTML shows the file "for reference only". The Markdown leaves
  it out: the page names the import of the file, which is where the installed package has it, in the installed version.
  The sentence that introduces the file is part of the viewer, so it goes with it.
- **The color swatch** of the tables of tokens and styles: left out, the value names the color.
- **A sentence that addresses the framework selector:** the Skills pages asked the reader to "select your framework to
  adapt the package name, skill name and commands below", above `FrameworkTabs`. The Markdown is written for one
  framework, so the sentence asked for a choice that is made. Removed from the pages, in the HTML too, where the
  selector shows the frameworks to choose from.

**Text that only makes sense on the Storefront** is wrapped in `StorefrontOnly` in the MDX, which writes nothing in
Markdown: "Try copying and pasting `1234` into any of the inputs in the example below", "(see first row in example)",
"The samples below use canonical pangrams". Such sentences had been handled in three ways before, moved into a
component, removed from the page or left as they were; one wrapper is less code and one rule. It is for text around a
component: a component without a counterpart in Markdown writes nothing itself (`Flag`, `Pangram`, `StylesheetViewer`).
The knowledge skill drops the wrapper with its content as well, as it drops every component it does not know. A
counterpart for text that only the Markdown has, `MarkdownOnly`, comes with its first use: the Storefront's test of the
components fails for one no MDX uses.

**Options considered** for content in a file of its own:

| Option                                                   | For                                                                           | Against                                                                                                 |
| -------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| The component writes the file to a path it knows         | The smallest change                                                           | Structure in a component, the same path in every output, no place that shows every difference           |
| The map of the output lists the extra files              | One place, per output, no change to the engine                                | A second list next to the pages, the component still has to link instead of inline, the page is derived |
| The component brings a document along, the map places it | Content and structure apart, one source, the page known, checked by the types | A change to the engine, and the component still decides that the content is a file of its own           |
| A second sitemap for the Markdown                        | Every difference, of any kind, in one tree                                    | Repeats about 170 pages, which drift                                                                    |

The third is implemented. It leaves question 2 open on purpose: patterns and templates never fit inline, so nothing
needed the choice yet.

### What the Markdown writes for a preview without its code

**Decided:** a preview without its code writes nothing, and a tab that holds nothing but previews opts out of Markdown
in the sitemap (`markdown: false`): the Examples tabs of SCSS, Emotion and vanilla-extract but those of Grid and Media
Query, which also explain the grid and the mixins, and the Examples tab of the focus style of Tailwind CSS, 31 tabs.
`llms.txt` names the Usage and API tabs of these pages, and a link to such a page leads to its first tab with Markdown.
The tabs are written again once their examples have code (#4931).

**What was there:** the Examples tabs of SCSS, Emotion and vanilla-extract show previews built with Tailwind CSS
classes, so the HTML hides their code (`ComponentStory` with `showCodeBlock={false}`): 54 previews on 36 tabs, and one
on a Tailwind CSS tab. Each element of most previews is labelled with the style it applies,
`border-radius: $radius-xs;`, so the Markdown wrote that text as a list, under the sentence "The preview applies these
styles, element by element:".

**Why it was open:** the list was a stopgap, and it was the content of these 36 tabs.

- It is no complete code: elements without a label are missing, such as the areas that make the halves and thirds of the
  grid, so an example can't be rebuilt from it.
- Where the text of a preview is a caption, the sentence is wrong: the Media Query tabs of the three solutions list
  `Media Query Min:`, `Media Query Max:` and `Media Query Min Max:` as styles.
- Without the picture, a list of declarations says little more than the API tab does.

**Options considered:**

| Option                                               | For                                                                    | Against                                                                                |
| ---------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Keep the list                                        | Nothing to do; the tabs are not empty                                  | Incomplete, wrong on the Media Query tabs, text read off a preview rather than written |
| Write nothing for a preview without its code         | Nothing wrong is written; the API and Usage tabs hold the declarations | 36 tabs of headings, which `llms.txt` lists unless these tabs get no Markdown at all   |
| The examples get their code before the merge (#4931) | Complete code an agent can copy, in the HTML too; the list goes        | Work on about 54 examples in three solutions, which holds the stack back               |
| The same after the merge, the list until then        | The stack is not held back                                             | The stopgap is published                                                               |

#4931 describes the code of the examples. Whichever option is taken, `ComponentStory` should not keep writing the text
of a preview once the examples show their code.

### How a page is split per framework

**Decided:** it stays derived. A page that stops differing per framework leaves snapshots of files that are no longer
written, which fail the Storefront's tests, and one that starts to differ needs new ones, so the kind of a page cannot
change unnoticed. It is looked at again should the framework become part of the address of the Storefront, or every page
differ per framework, neither of which is decided.

**What is there** (see [Frameworks](#frameworks)): nothing declares that a page differs per framework. Every page
without a `framework` on its sitemap page is rendered for each of the four frameworks, and the results are compared
(`collectPages`): the same, and it is one file; different anywhere, and it is a file per framework,
`<route>.<framework>.md`, with `<route>.md` as the index of them (`markdownFile`). One `<FrameworkSkill />` is enough.
Links keep their Storefront route until every page and its kind is known; the resolver then leads a link from a file
written for a framework to the variant of that framework, and one from a page that is the same for every framework to
the index (`markdownLinks`). The comparison runs before the links are resolved, so a page does not differ per framework
because it links one that does.

**What was looked at:**

- It is a difference in structure, one HTML page and five files, that the table of the
  [first decision](#where-the-markdown-differs-in-structure-from-the-html) does not name: it is derived, where the
  others are defined.
- A page that starts or stops differing per framework changes its files and what `<route>.md` holds, an index instead of
  the page. Nothing but the snapshots and `llms.txt` show it.
- A link to a heading passes when any variant of its target has that heading, not the variant the link leads to.
- The skills hold one framework each, so they need neither the split nor the index.

**Options considered:** keep it derived, with a test that lists the pages that differ per framework, so a change of kind
is a change to that list; or declare it in the sitemap and fail when the comparison disagrees.

## Later

- **Skills** (their own pull request): a knowledge skill ships the Storefront's Markdown files of its framework as its
  references, rendered through a map of its own, and the skill generator drops `renderMdxToMarkdown`, `rewriteDocLinks`
  and its MDX hook (`skill-mdx-loader.mjs`, `skill-mdx-hooks.mjs`). Its index, `SKILL.md`, has the shape of `llms.txt`,
  limited to the skill's framework, and describes the paths. Links within the skill are relative, everything else goes
  to the exact-version Storefront. The skill's formatters give way to the Markdown implementations, and `SKILL.md` may
  become MDX (`SKILL.mdx`) to compose Storefront fragments. `SKILL.md` links the tab files directly, since agents read
  files linked from other references only partially (Anthropic's best practices: references one level deep). Agent evals
  compare the new skill with today's before it replaces it.
- **Discovery:** "Copy as Markdown" for the selected framework, a CloudFront Function for `Accept: text/markdown`, a
  root `llms.txt` for the current major and `llms-full.txt`.
- **Authoring feedback:** a way to see a page's Markdown while writing it.
- **Agent evals:** tasks an agent has to solve with the Markdown alone, such as setting up PDS from a getting-started
  URL.
- **Search** for agents over the same Markdown, as an MCP or search endpoint (#4108).

## Trade-offs and alternatives

| Decision             | Chosen                                                                 | Alternatives                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Markdown output      | Run the MDX with a Markdown JSX runtime                                | **Parse without running,** as the skills do today: can't resolve expressions, imports or composed MDX. **React → HTML → Markdown:** one implementation per component, but lossy, with no Markdown-only content or framework variants.                                                                                                                                                                  |
| Providing components | Contract and Markdown in the package, React in the Storefront by alias | **Both implementations in the package:** the Storefront's state (framework, color scheme, links) would have to be injected, which Server Components can't read from context. **Components in the Storefront, resolved per target by a hook** (the first slice): MDX outside the Storefront would depend on it. **Components provided globally,** without imports: implicit, and no typing for authors. |
| Example modules      | A `markdown` export condition in the examples package                  | **The data-only module as the default, React by alias:** about 390 aliases. **A lazily loaded preview:** changes how the Storefront renders previews.                                                                                                                                                                                                                                                  |
| Location             | `shared/projects/docs-components`                                      | **`storefront/projects`:** examples would depend on the Storefront. **Top level:** a package of its own for what is still an internal tool.                                                                                                                                                                                                                                                            |
| Renderer output      | mdast nodes                                                            | **Markdown strings:** simplest to write, but nesting and escaping need care in every component.                                                                                                                                                                                                                                                                                                        |
| Page files           | None: `llms.txt` names the tabs, each tab has a table of contents      | **A page index** at the route of a page with tabs, listing its tabs with descriptions and sections: a third fetch on the way to a tab, 122 more files, and a file for a route that only redirects. **The page with all its tabs:** one read, but 20–50 KB for many component pages, which fetch tools truncate or summarize.                                                                           |
| Examples             | Inline in the tab that shows them, as in HTML                          | **One file per example, indexed by its tab,** like today's skill: smaller files, but a second structure next to the sitemap, files without an HTML page, slugs, anchors and a shared setup to generate, about about 1,900 files instead of 1,300. **Rendered separately from the examples catalogue:** the drift between pages and Markdown this design removes.                                       |
| Patterns, templates  | Their code in a file each, next to its built page, linked by its page  | **Inline, as in a component's examples tab:** Forms, Tile and Personalized Mailing exceed 50,000 characters, the last one 100,000. **Inline up to the budget, files above it:** a page's layout would change with its size. **Links to the source files:** fetch tools convert `text/html` to Markdown, which strips the markup.                                                                       |
| Frontmatter          | `title`, `description`, `url`, `version`, `framework`                  | **Also `kind` and `components`:** only useful to filter example files, which there are none of. **None:** an agent couldn't tell the version or the canonical page of a file it got without its URL.                                                                                                                                                                                                   |
| Framework variants   | Only where a page differs, marked in `llms.txt`                        | **Every page per framework,** except the framework guides: one rule for every URL, but about 2,600 files, most of them identical copies, and readers of framework-independent pages such as the changelog have to pick a framework. To revisit if the Storefront itself becomes framework-dependent throughout.                                                                                        |
| Links per output     | One render, links rewritten by each output's resolver                  | **Relative links everywhere:** byte-identical files on the web and in the skills, but agents resolve `../` less reliably, and pasted text loses its base.                                                                                                                                                                                                                                              |
| `llms.txt`           | Sitemap pages, each linking its first tab and naming its tabs          | **Every tab linked:** about 80 KB, above the size budget; with every variant about 200 KB. **The tabs named once per category:** shorter, but wrong wherever a page's tabs differ, as in Developing and Must Know. **One `llms.txt` per category:** not part of the convention.                                                                                                                        |
| Links in MDX         | Storefront routes as Markdown links                                    | **A typed link object:** resolves the same way, but every internal link becomes JSX.                                                                                                                                                                                                                                                                                                                   |
| Changelog            | Linked on GitHub from News in `llms.txt`, no Markdown of its own       | **One file per major version:** v4 alone has about 98,000 characters, at the limit, and its version anchors read differently in Markdown. **Only the current major,** older ones on GitHub: the same limit.                                                                                                                                                                                            |

## Risks and mitigations

| Risk                                                                                       | Mitigation                                                                                                                                                 |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An alias that doesn't match makes Next load the Markdown implementation in the Storefront. | The aliases are generated from the package's component folders, and the pairing test fails for a component without a React implementation.                 |
| Every import of a page has to load in Node.                                                | Components and example modules resolve to code without React; data comes from meta packages. Anything else fails the build at the import, naming the file. |
| About 1,300 snapshot files.                                                                | They change only when the output does, and review tools collapse unchanged files.                                                                          |
| Node's module hooks (`module.register`) are not stable yet.                                | The hook only compiles `.mdx`. `module.registerHooks` is the synchronous replacement once it is stable.                                                    |
| Rendering every page for every framework makes the build slower.                           | Measured: about 45 ms to compile and render a page the first time, about 1.6 ms per further render; well under a minute for the whole Storefront.          |
