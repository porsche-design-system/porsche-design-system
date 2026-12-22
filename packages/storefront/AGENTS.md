# AGENTS.md — Storefront Package

> This file provides context for AI coding assistants working in `packages/storefront/`. See the root
> [`AGENTS.md`](../../AGENTS.md) for project-wide guidance.

## Overview

This package contains the **Next.js documentation site** for the Porsche Design System. It demonstrates best-practice
accessible usage of PDS components and must comply with **WCAG 2.2 AA**.

## Tech Stack

- **Framework**: Next.js 16 with App Router. Its APIs and conventions may differ from what you know: read the guide in
  `node_modules/next/dist/docs/` (hoisted to the repository root) before changing Next-specific code.
  `agentRules: false` in `next.config.ts` keeps `next dev` from writing its own rules block into this file.
- **Components**: `@porsche-design-system/components-react/ssr`
- **Styling**: Tailwind CSS
- **Content**: MDX for documentation pages

## Commands

```bash
# Build the examples the storefront frames – once, and again after changing them.
# `prebuild` copies packages/examples/projects/pages/dist-site into public/examples and fails without it.
# Their pages render <Example example={…} />, with each example imported by its id from @porsche-design-system/examples.
npm run build:examples

# Start dev server. It builds the storefront first and copies the search index into public/pagefind,
# because `next dev` renders no HTML for Pagefind to index.
npm run start:storefront

# Build storefront
npm run build:storefront

# Typecheck the Storefront and its projects (docs-components, skills, stackblitz), and their tests
npm run typecheck:storefront
npm run typecheck:storefront:tests

# Run unit tests
npm run test:unit:storefront

# Run end-to-end, accessibility, and visual regression tests
npm run test:e2e:storefront
npm run test:a11y:storefront
npm run test:vrt:storefront
```

## Prefer PDS Components

```tsx
// ✅ Prefer PDS React components
import { PButton, PLink } from '@porsche-design-system/components-react/ssr';

// ❌ Avoid re-inventing primitives like this:
<div onClick={handleClick} role="button">
  Click me
</div>;
```

- Use `@porsche-design-system/components-react/ssr` for UI primitives
- When you must use native HTML, maintain semantic correctness and match PDS behavior

## Keyboard Accessibility (Mandatory)

| Requirement   | Implementation                                                           |
| ------------- | ------------------------------------------------------------------------ |
| Tab-reachable | All interactive elements reachable via Tab                               |
| No traps      | Users can always Tab out; overlays return focus to trigger on close      |
| Route changes | `#main-content` takes the focus; its focus ring is drawn around the `h1` |
| Standard keys | `Enter`/`Space` for buttons; `Escape` to close dialogs                   |

## Focus Styling (Mandatory)

- **Do not** add global CSS that removes outlines
- Use `:focus-visible` for custom focus styling
- When styling native elements, ensure focus states match PDS visual expectations
- Prefer wrapping with or using a PDS component rather than inventing new focus styling
- With Tailwind CSS, the PDS focus ring is `focus-visible:outline outline-focus outline-offset-2` plus a `rounded-*`
  class. Don't keep a transparent outline for the unfocused state: High Contrast Mode paints it in a visible color

```css
/* ❌ Never do this globally */
*:focus {
  outline: none;
}

/* ✅ Prefer :focus-visible with compliant indicator */
button:focus-visible {
  outline: 2px solid var(--p-color-focus);
  outline-offset: 2px;
}
```

## High Contrast Mode (Mandatory)

- UI must remain usable under `@media (forced-colors: active)`
- Avoid using `forced-color-adjust: none` unless implementing a correct alternative

## MDX Content Guidelines

| Requirement       | Guidance                                                                 |
| ----------------- | ------------------------------------------------------------------------ |
| **Link text**     | Provide meaningful link text (avoid "click here", "here", "read more")   |
| **Images**        | Images must have appropriate `alt` text; decorative images use `alt=""`  |
| **Code examples** | Must be accessible by default (correct labels, focus, keyboard behavior) |
| **Headings**      | Maintain logical heading order (no skipped levels)                       |

Every page that renders content exports `metadata` with a `title` and a `description`. The title names the page after
its place in the sitemap, most specific first, and the root layout appends ` - Porsche Design System`:
`Button: Usage - Components` for a tab and `Blur - Tokens` for a page. `tests/unit/specs/sitemap.spec.ts` fails when a
page's title differs, and its error lists the expected one.

The preview of a shared link, in Slack or Teams, shows both: the root layout names no `title` and no `description` in
`openGraph` and `twitter`, so Next fills `og:title`, `og:description`, `twitter:title` and `twitter:description` from
the `metadata` of the page. A page sets neither `openGraph` nor `twitter`, because Next would replace those of the root
layout as a whole, their image included. `tests/unit/specs/linkPreviews.spec.ts` checks the tags of every page of the
export.

### Links and anchors

Every internal URL is written from the root, and the base path the Storefront is deployed under (`/v4`, `/pr-4777`, …)
is added in one place, never by a `<base>` element: `next/link` adds it and the trailing slash to routes, `withBasePath`
to files, and the skills generator turns the same routes into references or Storefront URLs. Each deployment is built
for its own base path, so all of it resolves at build time.

| Link to       | Write                                                    | Notes                                                                                                                                                         |
| ------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A page        | `[Button](/components/button/usage)`                     | A route of the sitemap, without a trailing slash. In TSX, use `DocsLink`, typed with `DocsHref`.                                                              |
| A section     | `[Do](/components/button/usage#do)` or `[Setup](#setup)` | The anchor of an `##` heading on that page, from `getHeadingAnchorId()` (GitHub-style slugs).                                                                 |
| A file        | `![Architecture](/assets/pds-architecture.png)`          | From the root, in `public/`: an image, or a download with `DownloadList`. As a Markdown link, only a file the Markdown build writes: `[llms.txt](/llms.txt)`. |
| Anything else | `[MDN](https://developer.mozilla.org)`                   | With its scheme.                                                                                                                                              |

- Use Markdown links in MDX, and `DocsLink` in JSX and TSX, for internal and external links alike. `next/link` is off
  limits: Biome rejects importing it in TSX, and the link test in MDX. Elements that render their own `<a>` (`PLink`,
  `PLinkPure`, `PLinkTile`, `<a>`) skip the base path; for a route, wrap a `DocsLink` in them, or pass
  `getRouteHref('/components/introduction')` where they can't take one.
- An image in TSX is a `DocsImage`, which takes a file of `public/` from the root and adds the base path. `next/image`
  doesn't add it to a `src` that is a string, so it is off limits like `next/link`: Biome rejects importing it.
- In TSX, everything else `next/link` doesn't render gets the base path from `withBasePath`: `iconSource`s, downloads,
  files. `tests/unit/specs/publicFiles.spec.ts` checks the sources: every file of `public/assets` they name exists, is
  written from the root and is passed to an element through `DocsImage`, `withBasePath` or `getStorefrontUrl`.
- Link previews need absolute URLs. The root layout sets `metadataBase` to `getStorefrontUrl()`, the origin with the
  base path, so URLs in `metadata`, such as the image of `openGraph`, are written from the root as well.
- The base path is the slug of the deployment, which the workflows pass as `NEXT_PUBLIC_BASE_PATH`; `getBasePath()`
  returns it, in the sources and in the scripts. No other package reads it.
- The live examples write their media as an app does, `assets/lights.jpg`, and show that code. The Storefront adds the
  base path to their previews: a story is rendered with `<StoryPreview baseUrl={withBasePath('/')}>`, which resolves its
  relative URLs as `<base>` would; the previews of the framework examples are generated code with their media from the
  root (`/assets/718.png`), into which the rule of `next.config.ts` inserts the base path when it compiles them
  (`scripts/previewAssetsLoader.cjs`).
- `DocsRoute` in `src/sitemap.ts` is the type of every route; a link to a page that doesn't exist fails the typecheck in
  TSX. A category or a page with tabs leads to its first entry (`getLandingPath()`), and its `page.tsx` redirects there.
- MDX isn't typechecked, so `tests/unit/specs/links.spec.ts` checks every link and image in it: routes, trailing
  slashes, anchors, files, no relative paths, tables of contents, unique heading anchors and redirects. The Markdown
  build checks the links of the pages it writes once more, on its output.
- After every build, `build:checkHtmlReferences` resolves each reference in the exported HTML the way a browser does,
  image preloads in `<head>` included, and fails for one that leaves the base path or misses its file. CI builds the
  production Storefront with the slug it deploys, so a missing base path fails there; locally, run
  `NEXT_PUBLIC_BASE_PATH=pr-1 npm run build` to see the same.

### MDX components

Every component MDX uses lives in `@porsche-design-system/docs-components`
([`projects/docs-components`](projects/docs-components/AGENTS.md)), in a folder of `src/components/` with its contract,
its Markdown implementation and its React implementation: a topic folder by how pages use it (`structure`, `content`,
`framework`, `playground`, `examples`, `reference`, `widgets`), one folder per component. MDX imports it from the
package: `import { Notification } from '@porsche-design-system/docs-components/content/Notification';`, which resolves
to `Notification.tsx` in the Storefront and to `Notification.md.ts` in the Markdown build. A component not imported from
the package fails the compilation of the page. The [`README.md`](projects/docs-components/src/components/README.md) is
the inventory: what each component is for, its Markdown output and its dependencies on the Storefront.

- A new component gets a folder in its topic with `<Name>.contract.ts`, `<Name>.md.ts` and `<Name>.tsx`, and a row in
  the inventory. `tests/unit/specs/mdxComponents.spec.ts` checks them, and that a new Storefront dependency is added on
  purpose.
- Wrap text that only makes sense on the Storefront, because it speaks about what a reader sees there ("see the example
  below", "try it in the preview"), in `<StorefrontOnly>`: the Markdown leaves it out. It is for text, a sentence or a
  part of one; a component without a counterpart in Markdown writes nothing itself.
- Wrap what an agent needs and a reader of the Storefront does not in `<MarkdownOnly>`: the Storefront leaves it out. So
  far that is how the components are written in each framework (Components › Introduction), which the Storefront shows
  with the code of every example. Use it sparingly: nobody who reviews the Storefront sees its content.
- Write Markdown wherever it can express something: links, inline code, bold. Use an MDX component instead of a PDS
  component or raw HTML, e.g. `DependencyList` instead of a row of `PTag`s. `tests/unit/specs/mdxPages.spec.ts` checks
  this, unused imports, tables of contents (from two `##` sections) and notification heading levels.
- Framework-aware content (`FrameworkCodeBlock`, `FrameworkLink`, `FrameworkName`, `FrameworkOnly`, `Notification` with
  `frameworks`) is resolved for every framework on the server; `framework/FrameworkContent` renders the selected one.
  The Storefront has no global framework switch yet, so a page with such content offers `FrameworkTabs` above it.

### Markdown for agents

Every page and tab of `src/sitemap.ts` is also written as Markdown, next to its HTML, by `npm run build:markdown`, the
`postbuild` of the Storefront (`scripts/buildMarkdown.ts`). It writes a file per tab, one per framework where a tab
differs per framework, each with YAML frontmatter, `llms.txt`, which lists the sitemap pages with their tabs, and a
`<link rel="alternate" type="text/markdown">` and a `<link rel="describedby">` to `llms.txt` into the HTML of each page.
Routes that only redirect, such as a page with tabs, get no file; links to them lead where they redirect. `next dev`
serves none of it. How a page is rendered is in
[`projects/docs-components/AGENTS.md`](projects/docs-components/AGENTS.md).

The Markdown mirrors the sitemap. Where it deviates is stated in one place, the definition of the output,
[`src/outputs/markdown.ts`](src/outputs/markdown.ts): the pages it leaves out, links elsewhere or adds, where a page and
an example are written, and how its files link. Neither the sitemap, a page nor a component decides any of it. What the
definition resolves to, every page and example with its file, is the snapshot
[`tests/unit/specs/__snapshots__/outputs/markdown.txt`](tests/unit/specs/__snapshots__/outputs/markdown.txt), so a
change to the structure shows in one diff.

- A new page or tab needs nothing but its sitemap entry and its `page.mdx`; the build fails for a sitemap entry without
  one. Every component MDX uses needs a Markdown implementation in `@porsche-design-system/docs-components`; the build
  fails for one without, naming it and its line.
- The framework guides name their framework on their sitemap page (`framework: 'react'`) and get one file for it. Other
  pages get a file per framework where their Markdown differs, `<route>.<framework>.md`, and `<route>.md` is then the
  index of them. Nothing declares that: a page that starts or stops differing shows in the snapshots.
- A page or tab whose content has no counterpart in Markdown is named in `exclude` of the definition, by its route or a
  pattern, e.g. an Examples tab that holds nothing but previews. `llms.txt` then leaves it out, and links to it lead to
  its HTML page.
- A page outside the sitemap gets Markdown by its entry in `extra`; `llms.txt` lists those pages in its last section,
  `Optional`. A sitemap page whose Markdown is published elsewhere is named in `linked` with its URL, and `llms.txt`
  links it in its place in the sitemap: the changelog, at about 270,000 characters, links its `CHANGELOG.md` on GitHub.
- `llms.txt` links every tab of a page, not only the first: an agent on the web may only open an address it was given,
  so a tab that is named but not linked can't be reached from the index. The variants of a page that differs per
  framework are one step further, linked by its `<route>.md`; listing them too would take the index above 100,000
  characters. The `SKILL.md` of a skill names the tabs, as its files are next to each other.
- A line of `llms.txt` holds the `description` of its page's `metadata`, unless that says the same of another page of
  its category but for their names, as "Learn how to use the Porsche Design System's Button component. …" does: the line
  is then the name of the page and its tabs (`src/outputs/outputIndex.ts`). A description that tells what its page holds
  is what an agent picks the page by.
- A rule that applies to no page fails the build, so a renamed or removed page can't leave one behind.
- An MDX file is written as it is. An example a page shows is written inline, unless `examples` of the definition names
  a file for its kind. So far that is the code of a pattern or template, next to its built page
  (`examples/patterns/header/overlay.md`). The page then links the file, and so does its line in `llms.txt`.
- Every link in the Markdown but an anchor within the same file is absolute, below the deployment's base path, and a
  broken one fails the build.
- `tests/unit/specs/markdownOutput.spec.ts` snapshots every file the build writes, so a change shows in the diff as
  agents read it. Update the snapshots with `-u` after `npm run build`. It fails for a file over 100,000 characters, and
  for one over 50,000 not listed in its `LARGE_FILES` with a reason, because fetch tools truncate or summarize larger
  files.

The knowledge skills are the second output of the same pages.
[`src/outputs/knowledgeSkill.ts`](src/outputs/knowledgeSkill.ts) defines the skill of a framework: the Markdown for that
framework alone, below `references/`, leaving out and linking elsewhere what the Storefront's Markdown does. Its files
link each other relative to the file that holds the link, so the skill is read without the web, and what it has no file
for leads to the Storefront of the release it describes. What a file holds is the same in both outputs
(`src/outputs/files.ts`).

- `build:skills` writes it (`projects/skills/src/knowledge/write.ts`) into `projects/skills/generated/`, from where the
  build of each wrapper copies the skills of its framework. The snapshots in
  `projects/skills/tests/specs/knowledge/__snapshots__/outputs/` list the files it resolves to for each framework. What
  a page holds is snapshotted once, as the Storefront's Markdown; of a skill, only its `SKILL.md` and its index of
  deprecated APIs are.
- Its `SKILL.md` is the index of the output, as `llms.txt` is the one of the Storefront's Markdown: both list the same
  pages in the same way (`src/outputs/outputIndex.ts`), from what the definition resolved to. It starts with the
  instructions of the skill, [`projects/skills/src/knowledge/SKILL.mdx`](projects/skills/src/knowledge/SKILL.mdx),
  rendered for the framework of the skill like a page:
  - They link a page by its Storefront route (`/components/introduction`), so the link is checked and written relative
    to `SKILL.md` where the skill has a file for the page. A file of the installed package is named as code
    (`../../tokens`), not linked.
  - What differs per framework is a `FrameworkOnly` block. The package of the framework is written
    `@porsche-design-system/components-{js|angular|react|vue}`, which the skill resolves when it is written.
  - A component never starts a line of a paragraph: Prettier breaks the paragraph there. It also rewrites a comment that
    spans lines.
- The index of deprecated APIs (`references/deprecations.md`) is derived from the meta packages, not from a page. It
  names the page that documents a replacement by the file the skill has for it (`skillReference`), and writing the skill
  fails for one it has no file for (`projects/skills/src/knowledge/deprecations/outputReferences.ts`).
- `build:skills` runs before the wrappers are built, and so before the Storefront. A page therefore imports nothing that
  is built later: a style package instead of the subpath of a wrapper (`@porsche-design-system/emotion`, not
  `@porsche-design-system/components-react/emotion`), and no file the Storefront's `prebuild` writes.
  `wrapperFree.spec.ts` of the skills project fails for a page that requests a wrapper.
- The link check of a skill takes the files the Storefront serves from their sources (`getKnowledgeSources`): the
  tracked files of `public/` and the built pages of the examples by the catalogue, which `prebuild` copies later.
- The skills project depends on the Storefront, never the other way round, and through one module: `@/outputs`
  ([`src/outputs/index.ts`](src/outputs/index.ts)), which gives it the definition of the skill, what the Storefront
  serves and what writes a file and an index. `storefrontBoundary.spec.ts` of the skills project fails for an import
  that crosses the boundary anywhere else, in either direction.

## File Structure

```
src/
├── app/                    # Next.js App Router pages
│   └── (main)/             # Route group
│       ├── components/     # Component documentation pages
│       ├── must-know/      # Guidelines (accessibility, etc.)
│       └── ...
├── components/             # React components for the site
│   └── common/             # Storefront chrome: navigation, tabs, selects, DocsLink
├── lib/                    # Utilities and helpers
└── styles/                 # Global styles
projects/
├── docs-components/        # Components MDX imports, in React and Markdown, and MDX to Markdown (@porsche-design-system/docs-components)
├── skills/                 # Agent skills generator (@porsche-design-system/skills)
└── stackblitz/             # StackBlitz projects (@porsche-design-system/stackblitz)
```

## Generating Configurator and Example Stories

When adding or updating documentation pages for a component in `src/app/(main)/components/{component}/`, keep the
configurator and examples pages driven by stories whenever possible. The stories live in `packages/examples`
([`projects/stories`](../examples/projects/stories)), one folder per example, named by its id. A page imports the
examples it shows by their id (`@porsche-design-system/examples/<id>`) and renders them with `<Example>`. The page is
the one place that says which examples a component shows, and in which order: its Markdown and the knowledge skill are
written from it.

### Story file rules

- The configurator's story is `packages/examples/projects/stories/src/components/{component}/default/story.ts`; an
  example's story, title and description are `story.ts`, `meta.ts` (`{ title }`) and `example.mdx` in
  `packages/examples/projects/stories/src/components/{component}/{slug}/`. `npm run build:examples:projects` makes it
  importable by its id, `components/{component}/{slug}`.
- Add `'use client';` at the top because storefront stories power interactive playgrounds.
- Export `Story<'p-component'>` objects for configurator-ready examples. `Story`, `SlotStories`, `ElementConfig` and the
  accessibility example types come from `@porsche-design-system/story-generator` (in
  [`packages/shared/projects/story-generator`](../shared/projects/story-generator)), which also generates a story's
  markup for every framework (`getStoryMarkup`, `wrapCode`) for the Storefront and the skills, and renders it live with
  `<StoryPreview>` from `@porsche-design-system/story-generator/react`.
- Export `SlotStories<'p-component'>` when slot content must be selectable in the configurator.
- Give every example a folder of its own; name its export like `{component}StoryCustomStyling`.
- For controlled components, model interactivity with `events` in the returned `ElementConfig` instead of embedding
  ad-hoc JavaScript in MDX.

### Configurator page recipe

Use the configurator page when the component should expose a playground UI.

```mdx
import { Configurator } from '@porsche-design-system/docs-components/playground/Configurator';
import componentDefault from '@porsche-design-system/examples/components/component/default';

<Configurator example={componentDefault} />
```

- Keep `export const metadata = { ... }` in the page.
- Keep the page heading with `ComponentStatus`.
- A component that is experimental or deprecated starts its introduction (`configurator/introduction.mdx`) with
  `<Notification heading="Experimental Component" headingTag="h2" state="warning">`, or `"Deprecated Component"`, which
  names what to use instead. `componentDocs.spec.ts` fails without it, and `llms.txt` marks the component.
- The API page lists the child components of the component, each under its own heading:
  `<ComponentApi api={componentMeta['p-select-option']} />`. `componentDocs.spec.ts` fails for a child that is missing
  on the API page of a parent that has one. Such a page explains the flags once, at its end: each `ComponentApi` gets
  `showLegend={false}`, and `<ComponentApiLegend apis={[…]} />` lists the same APIs.
- The configurator takes the default story with its slot stories (and a controlled variant of both, if exported); for a
  component without a declarative default (e.g. `p-toast`), the default is a framework example, which it shows with its
  code. `componentDocs.spec.ts` fails for a configurator page that shows another example than
  `components/{component}/default`.

### Examples page recipe

Use the examples page to showcase curated use cases:

```mdx
import { Example } from '@porsche-design-system/docs-components/examples/Example';
import { TableOfContents } from '@porsche-design-system/docs-components/structure/TableOfContents';
import advanced from '@porsche-design-system/examples/components/component/advanced';
import customLogic from '@porsche-design-system/examples/components/component/custom-logic';

<TableOfContents headings={[advanced.title, customLogic.title]} />

## {advanced.title}

<Example example={advanced} />

## {customLogic.title}

<Example example={customLogic} />
```

- `<Example>` renders the example's description and its preview with the code, whatever its kind. The page writes its
  heading, usually `## {example.title}`: `###` for a sub-example of the one before, a name of its own where the page
  names it apart from its title, none where the page's heading names it (a page of one example). `prebuild` fills the
  `TableOfContents` from the `##` headings.
- Import every example the page shows on its own: a page loads the stories and previews it imports, and only those.
- Prefer a story (`packages/examples/projects/stories`). Write a framework example only for custom logic, by adding its
  `meta.ts` (and its `example.mdx`) to `packages/examples/projects/framework/src/<id>/` and generating the project (see
  its [`AGENTS.md`](../examples/projects/framework/AGENTS.md)).
- Preserve `metadata` and `ComponentStatus` imports on the page.
- Add `TableOfContents` when the page contains multiple example sections.
- Keep example copy and generated markup accessible by default: meaningful headings, visible focus, keyboard support,
  and proper accessible names.

## Testing Expectations

When you add new interactive examples or components:

| Test Type             | Action                                                                    |
| --------------------- | ------------------------------------------------------------------------- |
| **Axe checks**        | Add/update automated axe tests if new interactive patterns are introduced |
| **HCM/text zoom VRT** | Ensure new UI doesn't break under forced-colors or 200% zoom              |
| **Keyboard test**     | Manually verify Tab order and keyboard operability                        |

## Primary Accessibility Reference

Follow the internal accessibility guidance pages:

- [`src/app/(main)/must-know/accessibility/introduction/page.mdx`](<src/app/(main)/must-know/accessibility/introduction/page.mdx>)
  — PDS accessibility approach and testing stages
- [`src/app/(main)/must-know/accessibility/dos-and-donts/page.mdx`](<src/app/(main)/must-know/accessibility/dos-and-donts/page.mdx>)
  — practical integration do's and don'ts for consumers

It documents expected testing stages:

- AXE-Core automated checks
- High Contrast Mode (HCM) visual regression tests
- 200% text zoom visual regression tests

## Accessibility documentation conventions

When adding or updating accessibility documentation in the storefront:

| Topic                          | Guidance                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Central vs component**       | Cross-cutting integration mistakes live on the [Do's and Don'ts](/must-know/accessibility/dos-and-donts) page. Each component Accessibility tab includes its own do/don't list and examples, even when content overlaps.                                                                                                                                                                                                       |
| **Usage vs Accessibility**     | The Usage tab is for design/UX guidance. The Accessibility tab is for keyboard, ARIA, and technical integration.                                                                                                                                                                                                                                                                                                               |
| **Code examples**              | Use vanilla-js web component markup (`<p-button>`, kebab-case attributes). Pass ARIA via `aria="{ 'aria-label': '...' }"`.                                                                                                                                                                                                                                                                                                     |
| **Page structure**             | Keep conceptual guidance in `overview.mdx` under `## Development considerations`, including `### Common do's and don'ts` bullet rules. Anti-pattern/recommended pairs live in `packages/examples/projects/stories`, next to the stories (`components/<component>/accessibility/<slug>`), not in MDX.                                                                                                                           |
| **Do/don't examples**          | Pair each actionable do/don't with an `antiPattern`/`recommended` example pair. Include host-vs-`aria` prop examples for interactive components.                                                                                                                                                                                                                                                                               |
| **Story-driven examples**      | Put each pair in `packages/examples/projects/stories/src/components/<component>/accessibility/<kebab-case-name>/example.ts`. Export one `<metadataKey>A11yExample` object that `satisfies AccessibilityExample`. Host-level `aria-*` attributes belong in `properties` (e.g. `'aria-haspopup': 'dialog'`). Imperative examples must use a complete cross-framework `ExampleMarkupSample`.                                      |
| **Snippet, not runnable file** | Accessibility pairs render as bare markup — no HTML document, component shell or SFC blocks — so the anti-pattern and the recommendation stay diffable at a glance. Keep the two sides structurally identical apart from the accessibility difference being taught.                                                                                                                                                            |
| **Naming**                     | Directory is kebab-case and makes the id, `components/<component>/accessibility/<directory>`; the export is its lower-camelCase form plus `A11yExample`. Preserve word boundaries: `icon-only-…` → `iconOnlyButtonWithoutAccessibleNameA11yExample`, not `icononly-…`. The `name` of the example is its title.                                                                                                                 |
| **Page composition**           | `page.mdx` imports `overview.mdx` and `tests.mdx` and renders `<AccessibilityOverview />`, then `<A11yIntegrationExamples examples={getAccessibilityExamples([…])} />` (which owns the `## Integration examples` H2), then `<AccessibilityTests />`. Every H2 listed in `<TableOfContents>` must exist in `overview.mdx`/`tests.mdx` in the same order. Each pair renders one framework selector driving both of its snippets. |
| **Comments in snippets**       | Comments are a first-class node: return `{ comment: 'text' }` from the generator (top level or among `children`). It is emitted per framework — `<!-- text -->` for vanilla-js/Angular/Vue, `{/* text */}` for React — so each snippet is valid in the language its code fence claims. Never write a comment as a raw string; multiline strings are rejected outright, so imperative code needs an `ExampleMarkupSample`.      |
| **When to add do/don't**       | Prioritize high-integration-risk components: interactive controls, forms, overlays, and keyboard-heavy widgets (carousel, tabs).                                                                                                                                                                                                                                                                                               |

Example in MDX:

````mdx
## Development considerations

### Common do's and don'ts

- **Do** pass ARIA via the `aria` prop.
- **Don't** add native `aria-*` attributes on the component host.

## Integration examples

### Short pattern title

❌ Anti-pattern

```js
<p-button aria-label="Open">Open</p-button>
```

✅ Recommended

```js
<p-button aria="{ 'aria-label': 'Open product details' }">Open</p-button>
```
````

List the integration examples on the accessibility page of the component, by id, in their order:

```mdx
<A11yIntegrationExamples
  examples={getAccessibilityExamples(['components/checkbox/accessibility/hidden-label-without-accessible-name'])}
/>
```

Define the complete pair in
`packages/examples/projects/stories/src/components/checkbox/accessibility/hidden-label-without-accessible-name/example.ts`:

```ts
import type { AccessibilityExample } from '@porsche-design-system/story-generator';

export const hiddenLabelWithoutAccessibleNameA11yExample = {
  name: 'Hidden label without accessible name',
  antiPattern: {
    kind: 'story',
    story: {
      generator: () => [{ tag: 'p-checkbox', properties: { name: 'terms', hideLabel: true } }],
    },
  },
  recommended: {
    kind: 'story',
    story: {
      generator: () => [
        {
          tag: 'p-checkbox',
          properties: { name: 'terms', hideLabel: true, label: 'I accept the terms and conditions' },
        },
      ],
    },
  },
} satisfies AccessibilityExample;
```

## Done Checklist

Before finishing any UI work:

- [ ] Keyboard-only usage works
- [ ] Focus is always visible
- [ ] Works in forced-colors (HCM)
- [ ] Meets WCAG 2.2 AA for semantics, names, and contrast
- [ ] MDX content uses meaningful link text and appropriate alt text
