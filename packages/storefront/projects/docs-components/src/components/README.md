# MDX components

Every component MDX imports, grouped by how pages use them, one folder each, with its contract and both of its
implementations, so every page renders in the Storefront and to Markdown, see [`AGENTS.md`](../../AGENTS.md).

## Rules

- MDX imports a component from `@porsche-design-system/docs-components`, at the path of its folder here:
  `import { Notification } from '@porsche-design-system/docs-components/content/Notification';`. The exports of the
  package resolve that to `Notification.tsx`, the React implementation, and under the `markdown` condition to
  `Notification.md.ts`, the Markdown implementation. Both export the same components, and the React module nothing else.
- `Notification.contract.ts` declares the props both implementations take, Markdown as
  `defineMarkdownComponent<NotificationProps>` and React as `ReactProps<NotificationProps>`, and holds the values both
  need. A component without props and shared values has no contract.
- A folder holds the component and the modules only it uses, such as its client part. A module several components of a
  topic use sits next to their folders, e.g. `framework/FrameworkContent.tsx`. `elements/` holds what Markdown syntax
  renders to in React, which the Storefront's `mdx-components.tsx` takes from the package (`./elements`). MDX imports
  neither.
- A module the Markdown build loads is named `*.md.ts` or `*.contract.ts`, the helpers of a topic included, and imports
  neither React nor the Storefront. Every other module is React.
- Imports are relative. An `@/…` import is a dependency on the Storefront, which only a React module has. The tables
  below name them, and `STOREFRONT_DEPENDENCIES` in the spec lists the allowed ones.
- The Storefront's `tests/unit/specs/mdxComponents.spec.ts` checks the imports, the folders, both implementations, this
  inventory and the Storefront dependencies. Its `tests/unit/specs/mdxPages.spec.ts` checks the pages: no unused
  imports, no PDS components, Markdown instead of HTML, tables of contents and notification heading levels.

## Inventory

The Markdown column is what the Markdown implementation of the component writes; a helper has none.

### `elements/` What Markdown syntax renders to

| Module              | Purpose                                                                      | Storefront dependencies          |
| ------------------- | ---------------------------------------------------------------------------- | -------------------------------- |
| `mdxComponents.tsx` | The mapping of Markdown syntax to React: headings, lists, tables, links, …   | `DocsHref`, `DocsImage`          |
| `Typography.tsx`    | Headings `H1`–`H6` and paragraphs `P`, also for components that match prose. | `DocsLink`, `getHeadingAnchorId` |
| `CodeBlock.tsx`     | Highlighted, scrollable code, for code blocks and components.                | –                                |
| `InlineLink.tsx`    | A link within prose, for Markdown links and components; a file plainly.      | `DocsLink`                       |

### `structure/` Page structure

| Component           | Purpose                                                                                         | Markdown                                                                                                   | Storefront dependencies          |
| ------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `TableOfContents`   | Links to the `##` sections of a page, and to the `SubsectionHeading`s below them.               | A list of links to the anchors, under a bold label.                                                        | `DocsLink`, `getHeadingAnchorId` |
| `SubsectionHeading` | A `###` heading with an anchor, for a table of contents to link to.                             | `###`.                                                                                                     | –                                |
| `ComponentStatus`   | Marks a deprecated or experimental component next to its heading.                               | The status in brackets, which joins the heading: `# Display (deprecated)`. Nothing for a stable component. | –                                |
| `StorefrontOnly`    | Text that only makes sense on the Storefront, because it speaks about what a reader sees there. | Nothing.                                                                                                   | –                                |

### `content/` Building blocks for prose

| Component        | Purpose                                                                          | Markdown                                                                                                  | Storefront dependencies                       |
| ---------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `Notification`   | A notice with a heading. `frameworks` shows it only for the frameworks it names. | A blockquote with the heading in bold; with `frameworks`, only in their outputs.                          | `useStorefrontFramework` (`FrameworkContent`) |
| `ContentCallout` | A highlighted aside, e.g. a shortcut above the regular instructions.             | A blockquote with the title in bold.                                                                      | –                                             |
| `ContentTabs`    | Alternative variants of the same step, e.g. installation methods.                | Every tab in order, each under its label as a heading, one level below the heading of the page before it. | –                                             |
| `PromptBox`      | A prompt for an AI agent, with a copy button.                                    | The prompt as a code block of plain text.                                                                 | –                                             |
| `Code`           | Inline code that doesn't wrap, or a value that isn't selectable.                 | Inline code.                                                                                              | –                                             |
| `DependencyList` | The dependencies a guide is based on, e.g. `react@19`.                           | A list of `name@version`.                                                                                 | –                                             |
| `DownloadList`   | Files in `public/` to download.                                                  | A list of links to the files.                                                                             | –                                             |
| `Flag`           | A decorative flag in front of a heading, e.g. the script of a pangram.           | Nothing; the text names what it stands for.                                                               | –                                             |

### `framework/` Content that follows the selected framework

Each component resolves its content for every framework on the server and renders the selected one through
`FrameworkContent`. A Markdown output is written for one framework and renders only its content.

| Component                  | Purpose                                                                                                            | Markdown                                                                                 | Storefront dependencies                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `FrameworkTabs`            | Selects the framework for the whole Storefront.                                                                    | Nothing.                                                                                 | `useStorefrontFramework`, `FRAMEWORKS_WITH_NEXT` |
| `FrameworkCodeBlock`       | Code built per framework, e.g. an install command.                                                                 | The code of the output's framework.                                                      | –                                                |
| `FrameworkLink`            | A link whose route depends on the framework.                                                                       | The link of the output's framework.                                                      | `DocsHref`, `DocsLink`                           |
| `FrameworkName`            | The selected framework's name or suffix; `FrameworkPackage` and `FrameworkSkill` its package and skill names.      | The text of the output's framework, which joins the text around it, also in inline code. | –                                                |
| `FrameworkContent.tsx`     | Renders the content of the selected framework, resolved on the server; Next.js gets React's unless it has its own. | –                                                                                        | `useStorefrontFramework`, `FrameworkWithNext`    |
| `FrameworkCodePreview.tsx` | The framework tabs and the code they select.                                                                       | –                                                                                        | `useStorefrontFramework`, `FrameworkWithNext`    |

### `playground/` Live demos with their code

| Component                        | Purpose                                                                                                                                                           | Markdown                                                                                                               | Storefront dependencies                                                                                        |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `Configurator`                   | The playground of a component's default example (`example={…}`): controls for its props, slots and CSS variables, or the code and preview of a framework example. | The code of the default example in the output's framework, followed by a sentence that links the API of the component. | `useStorefrontColorScheme`, `useStorefrontFramework`, `getFlags`, `withBasePath`                               |
| `ComponentStory`                 | A story with its code for every framework; `Example` renders a story example with it, the styles pages and the accessibility statement their own stories.         | The story's code in the output's framework; nothing for a preview without its code.                                    | `useStorefrontColorScheme`, `useStorefrontFramework`, `withBasePath`                                           |
| `ComponentExamplePlayground.tsx` | A framework example's code with its live preview, which `Example` renders.                                                                                        | The example's code in the output's framework, which `Example` writes.                                                  | `useStorefrontColorScheme`, `useStorefrontFramework`, `splitVanillaJsCode`, `createStackblitzMarkupFromSample` |
| `Playground.tsx`                 | A live demo above its code.                                                                                                                                       | –                                                                                                                      | –                                                                                                              |

### `examples/` Framed pages and accessibility code pairs

| Component                 | Purpose                                                                                                                                                                                                   | Markdown                                                                                                                                                                                                                | Storefront dependencies                                                                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Example`                 | An example of `@porsche-design-system/examples`, imported by its id (`example={…}`): its description and preview, for a story, a framework example, a pattern or a template; the page writes its heading. | A story or a framework example: its description and its code in the output's framework. A pattern or template: its description, links to its built page and its code, which gets a file of its own, and its components. | `toDeployedExample`, `getBasePath`                                                                                                                                      |
| `WebsiteViewer`           | Frames a page, resizable, with its code and links to its source. An example built for the dark scheme as well is shown, and opened in StackBlitz, in the scheme of the storefront.                        | A demo app: links to it and its source. A pattern or template: the links `Example` renders.                                                                                                                             | `DocsLink`, `useResizeHandle`, `useStorefrontColorScheme`, `withMediaOrigin`, `followsStorefrontColorScheme`, `withColorScheme`, `localPorscheDesignSystemMajorVersion` |
| `A11yIntegrationExamples` | Pairs of an accessibility anti-pattern and its fix, per framework, which the page resolves from the catalogue (`getAccessibilityExamples`).                                                               | `## Integration examples`, then each example under its title: both snippets in the output's framework.                                                                                                                  | `useStorefrontFramework`                                                                                                                                                |
| `examples.contract.ts`    | The examples as the components read them, by kind, and the background of a preview.                                                                                                                       | –                                                                                                                                                                                                                       | –                                                                                                                                                                       |
| `pageExample.md.ts`       | The code of a pattern or template as a document a page brings along, and the links to it.                                                                                                                 | –                                                                                                                                                                                                                       | –                                                                                                                                                                       |

### `reference/` Generated from meta packages and published files

The tables render their entries through `MetaTable.tsx` and their descriptions through `InlineMarkdown.tsx`.

| Component                    | Purpose                                                                                                                  | Markdown                                                                                                                                                          | Storefront dependencies |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `ComponentApi`               | Props, events, slots and CSS variables of a component.                                                                   | A table per section under its heading, with the table of contents above; flags in words, deprecated values apart, a union of more than 30 values below its table. | `getFlags`              |
| `ComponentOverview`          | The props, events and slots of every component, side by side.                                                            | A list with an item per component: its props, required props, events, named slots and nested components, linking its API.                                         | `getFlags`              |
| `ElementInternalsComponents` | The components that take part in forms through `ElementInternals`.                                                       | Inline code per tag name, from the same data (`data.ts`).                                                                                                         | –                       |
| `TokensTable`                | Design tokens.                                                                                                           | A table of the same entries, without the color swatch.                                                                                                            | –                       |
| `StylesTable`                | The Emotion and vanilla-extract styles.                                                                                  | A table of the same entries, without the color swatch.                                                                                                            | –                       |
| `ScssVariablesTable`         | SCSS variables.                                                                                                          | A table of the same entries, without the color swatch.                                                                                                            | –                       |
| `ScssMixinsTable`            | SCSS mixins.                                                                                                             | A table of the same entries.                                                                                                                                      | –                       |
| `TailwindVariablesTable`     | Tailwind CSS theme variables.                                                                                            | A table of the same entries, without the color swatch.                                                                                                            | –                       |
| `TailwindUtilitiesTable`     | Tailwind CSS `@utility` classes.                                                                                         | A table of the same entries.                                                                                                                                      | –                       |
| `CssVariablesTable`          | The CSS variables of the stylesheets.                                                                                    | A table of the same entries, without the color swatch.                                                                                                            | –                       |
| `ColorSchemeClassesTable`    | The color scheme classes of the stylesheets.                                                                             | A table of the same entries.                                                                                                                                      | –                       |
| `PartialDocs`                | The usage of a partial per framework, its alternatives and its output; the page passes the first two (`getPartialDocs`). | The usage in the output's framework, with Next.js for React, and the call and line each alternative changes; no output.                                           | `FRAMEWORKS_WITH_NEXT`  |
| `StylesheetViewer`           | The formatted source of a published stylesheet, for reference only.                                                      | Nothing: the page names the import of the file.                                                                                                                   | –                       |
| `MetaTable.tsx`              | A table with one row per meta entry.                                                                                     | –                                                                                                                                                                 | –                       |
| `InlineMarkdown.tsx`         | The bold, code and links of descriptions in the meta packages.                                                           | –                                                                                                                                                                 | –                       |
| `metaTable.md.ts`            | The Markdown table with one row per meta entry, and the code and descriptions of its cells.                              | –                                                                                                                                                                 | –                       |

### `widgets/` Used on one or two pages

| Component                     | Purpose                                       | Markdown                                                                                         | Storefront dependencies |
| ----------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------- |
| `BrowserSupport`              | The browser versions a component needs.       | A table with a row per browser: the version it needs, and its note where the support is partial. | –                       |
| `SkillFacts`                  | What a skill may do, on every skill page.     | A table of the aspects and their details, then the note on which of them a tool enforces.        | –                       |
| `Pangram`                     | A pangram in a script, in three font weights. | Nothing; the text around it names the script and its fonts.                                      | –                       |
| `OpenBugTemplateInStackBlitz` | Opens a bug report template in StackBlitz.    | A sentence pointing to the HTML page, which opens it.                                            | `ThemeSelect`           |
