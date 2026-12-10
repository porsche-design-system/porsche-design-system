# Storefront

## Scripts

### Table of Contents

**Script:** `build:generateTableOfContents`

This script automatically generates a table of contents for any page that includes the
`<TableOfContents headings={[]} />` component.  
It scans the file for `##` (H2) markdown headings and populates the `headings` array accordingly.

---

### Prepare Partial Results

**Script:** `build:preparePartialResults`

Since our partials can't be executed at runtime, this step ensures we can show the output of the partials in the
documentation.

---

### Generate Components Bundle for StackBlitz

**Script:** `build:generateComponentsBundleForStackBlitz`

When developing locally, changes made to the Porsche Design System need to be reflected when opening in Stackblitz.  
This script creates a local bundle of all Porsche Design System packages—such as `components-js`, `components-react`,
`components-angular`, and `components-vue`. So it can be sent to StackBlitz as a local folder.

---

### Prepare Changelog

**Script:** `build:prepareChangelog`

This script copy's and adjusts the `CHANGELOG.md` file found at `packages/components/CHANGELOG.md`.  
It generates a table of contents for recent releases and updates the headings to be linkable.

---

## Environment Variables

Next.js builds (`next build`) don't work with `NODE_ENV=development` in order to create a build for testing purposes.  
To address this, we use a custom environment variable: `NEXT_PUBLIC_PDS_ENV`.

Set `NEXT_PUBLIC_PDS_ENV=development` to build the app using local resources.

To check this value in your code, use the `isDevEnvironment` utility from:  
`packages/storefront/src/utils/isDev.ts`.

## Configurator

### ElementConfig

An `ElementConfig` is an abstract way of describing an HTML structure. It can be used to generate vanilla JavaScript,
React, Vue, and Angular syntax. Each config consists of a tag, properties, and children.

- **Tag**: The name of the HTML element (e.g., `p-button`, `input`, etc.).
- **Properties**: The attributes to be applied to the element. These are defined using React-style syntax (`class`
  becomes `className`, etc.).
- **Children**: The content of the element, which can be a string (for text content) or other `ElementConfig` objects
  (for nested structures).

`ElementConfig`s are used for both the dynamic configuration of components and static examples.

```typescript
const config: ElementConfig = {
  tag: 'p-link',
  properties: { compact: true, variant: 'secondary' },
  children: [{ tag: 'a', properties: { href: 'https://porsche.com' }, children: ['Some label'] }],
};
```

Generated output:

```html
<p-link variant="secondary" compact="true">
  <a href="https://porsche.com"> Some label </a>
</p-link>
```

```jsx
<PLink variant="secondary" compact={true}>
  <a href="https://porsche.com">Some label</a>
</PLink>
```

```angular181html
<p-link variant="secondary" [compact]="true">
  <a href="https://porsche.com">
    Some label
  </a>
</p-link>
```

```vue
<PLink variant="secondary" :compact="true">
  <a href="https://porsche.com">
    Some label
  </a>
</PLink>
```

### Story

To use the configurator, you need to create a component "story". A story consists of a **state** and a **generator
function**.

- **State** defines the default configuration: properties and slots selected in the configurator.
- **Generator function** produces an array of `ElementConfig`s using the current state. The state is passed as an
  argument and can be used to apply values to the generated element(s).

The `properties` object in the `state` contains attributes that should be applied directly to the component tag.
Whenever the configurator changes (for instance, when a user toggles a checkbox or selects a different option), the
`state` is refreshed automatically. This updated state is then passed into the `generator` function, which produces a
new `ElementConfig` based on the latest values. That updated config is used to generate the final markup (vanilla JS,
React, Vue, or Angular) that reflects the current state of the component setup in the configurator.

```typescript
export const flyoutStory: Story<'p-flyout'> = {
  state: {
    properties: {
      open: false,
    },
  },
  generator: ({ properties } = {}) => [
    {
      tag: 'p-flyout',
      properties,
      children: ['Some content'],
    },
  ],
};
```

### Slots

For some components, you may want to make slots configurable—such as toggling a `header` slot in a flyout or switching
between different types of default slot content like basic or scrollable content. To support this, you can define
`SlotStories`.

A `SlotStories` object allows you to configure different slot variations. Each slot is represented by a key in the
object:

- The **default** slot is always keyed as `default`.
- Named slots (e.g. `header`, `footer`) use their respective names as keys.

Within each slot, you define one or more configurations. These configurations are objects that include:

- A `name`, which is used for display in the configurator UI.
- A `generator` function, which returns one or more `ElementConfig`s for that slot.

```typescript
export const flyoutSlotStories: SlotStories<'p-flyout'> = {
  header: {
    basic: {
      name: 'Basic',
      generator: () => [
        {
          tag: 'p-heading',
          properties: { slot: 'header', size: 'lg', tag: 'h2' },
          children: ['Some Heading'],
        },
      ],
    },
  },
  default: {
    basic: {
      name: 'Basic',
      generator: () => [{ tag: 'p-text', children: ['Some Content'] }],
    },
    scrollable: {
      name: 'Scrollable Content',
      generator: () => [
        { tag: 'p-text', children: ['Some Content Begin'] },
        { tag: 'div', properties: { style: { width: '10px', height: '120vh', background: 'deeppink' } } },
        { tag: 'p-text', children: ['Some Content End'] },
      ],
    },
  },
};
```

To use slots in a `Story`, they must be defined in the story's `state`. This determines which slots are enabled by
default in the configurator.

The `slots` object in the state specifies which slot configurations to apply. Each slot key (e.g. `header`, `default`)
is assigned a specific configuration from the corresponding `SlotStories`.

During rendering, these slot configurations are passed into the generator function as part of the state. Within the
generator, you can call each slot's `generator` function to produce the appropriate `ElementConfig`s and place them in
the correct position within the component's children array.

```typescript
export const flyoutStory: Story<'p-flyout'> = {
  state: {
    properties: {
      open: false,
    },
    slots: {
      header: flyoutSlotStories.header.basic,
      default: flyoutSlotStories.default.basic,
    },
  },
  generator: ({ properties, slots } = {}) => [
    {
      tag: 'p-flyout',
      properties,
      children: [...(slots?.header?.generator() ?? []), ...(slots?.default?.generator() ?? [])],
    },
  ],
};
```

This structure allows you to dynamically switch between slot content in the configurator, giving you full flexibility in
how each slot is rendered.

### Controlled State

To support controlled components like `p-flyout`, you need to define an `EventConfig`. This configuration enables the
component to respond to events and update its props based on user interaction.

For controlled state to function correctly:

- The controlled prop (e.g. `open`) **must be defined** in the story’s `state.properties`.
- An event handler is configured via `EventConfig`, which describes how the state should change in response to a
  specific event.

The full `EventConfig` includes the following options:

- `target`: The tag of the component that should receive the updated prop.
- `prop`: The name of the prop to update.
- `value`: A static value to set for the prop, used when the new value isn’t extracted from an event (e.g. toggling
  between true/false).
- `eventValueKey`: A string that indicates which key from the `CustomEvent` detail should be used to extract the new
  value. For example, if `e.detail.open` holds the new value, use `'open'`.
- `eventType`: The name of the custom event’s TypeScript detail type (e.g. `AccordionUpdateEventDetail`). This is used
  to correctly type the event listener.
- `negateValue`: A boolean that, if true, negates the event value before applying it to the target prop (useful for
  toggle behaviors like "like"/"unlike").

This configuration not only makes interactive components work with the configurator, but also ensures the generated
markup reflects the component's controlled behavior accurately.

```typescript
export const accordionStory: Story<'p-accordion'> = {
  state: {
    properties: { open: false },
  },
  generator: ({ properties } = {}) => [
    {
      tag: 'p-accordion',
      properties,
      events: {
        onUpdate: {
          target: 'p-accordion',
          prop: 'open',
          eventValueKey: 'open',
          eventType: 'AccordionUpdateEventDetail',
        },
      },
      children: [
        {
          tag: 'p-heading',
          properties: { slot: 'summary', tag: 'h2', size: 'sm' },
          children: ['Some Heading'],
        },
        'Some content',
      ],
    },
  ],
};
```

Output (vanilla-js):

```html
<p-accordion>
  <p-heading slot="summary" tag="h2" size="sm">Some Heading</p-heading>
  Some content
</p-accordion>

<script>
  const accordion = document.querySelector('p-accordion');
  accordion.addEventListener('update', (e) => (e.target.open = e.detail.open));
</script>
```

### Usage

The configurator starts from the component's default example, `components/<component>/default`:

```mdxjs
import flyoutDefault from "@porsche-design-system/examples/components/flyout/default";
import { Configurator } from "@porsche-design-system/docs-components/playground/Configurator";
<Configurator example={flyoutDefault} />
```

## Component Examples

Every example lives in [`packages/examples`](../examples/AGENTS.md), one folder per example, named by its id. A page
imports the examples it shows by their id and renders each with `<Example>` below its heading, whatever its kind; the
component's `{component}.meta.ts` lists their ids, in the order of the page, for the skill (`componentDocs.spec.ts`
checks both agree).

```mdxjs
import jumpToSlide from "@porsche-design-system/examples/components/carousel/jump-to-slide";
import { Example } from "@porsche-design-system/docs-components/examples/Example";

## {jumpToSlide.title}

<Example example={jumpToSlide} />
```

There are two kinds of component examples:

- **Stories**, for simple examples based on the Configurator, without custom JavaScript: markup and, optionally, simple
  controlled behavior via `EventConfig`. See [`projects/stories`](../examples/projects/stories/AGENTS.md).
- **Framework examples**, for more advanced examples that require manual control or custom logic, written by hand for
  every framework.

### Framework examples

1. **Add Examples**

Create the example in each framework-specific package:

- `vanilla-js`: `porsche-design-system/packages/components-js/src/examples`
- `angular`: `porsche-design-system/packages/components-angular/src/app/examples`
- `react`: `porsche-design-system/packages/components-react/src/examples`
- `vue`: `porsche-design-system/packages/components-vue/src/examples`

⚠️ Follow the correct file naming conventions and update each app's routing to ensure the example is accessible during
development.

2. **Register the Example**

Add a `meta.ts` in `packages/examples/projects/framework/src/<id>/`, the folder naming the example
(`components/carousel/jump-to-slide`), with its title, the components it shows and its `source` in the example apps. Run
`npm run build:examples:projects` to generate the code of every framework and the live preview, and to make the example
importable by its id.

3. **Use in Storefront**

Import the example by its id, render it with `<Example>` below its heading as shown above, and add its id to the
component's meta.
