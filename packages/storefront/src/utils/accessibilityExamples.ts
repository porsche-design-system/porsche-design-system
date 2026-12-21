import { type AccessibilityExample, type Example, type ExampleId, examples } from '@porsche-design-system/examples';

type AccessibilityExampleId = Extract<ExampleId, `components/${string}/accessibility/${string}`>;

/**
 * The accessibility examples of a component, by the ids its accessibility page lists, in their order, for the page to
 * pass to `<A11yIntegrationExamples>`. Fails for an id that is no accessibility example. Their snippets are resolved when the catalogue is built, which fails on an empty or
 * imperative variant, so they are strings for every framework.
 */
export const getAccessibilityExamples = (ids: readonly AccessibilityExampleId[]): AccessibilityExample[] =>
  ids.map((id) => {
    const example = (examples as Partial<Record<ExampleId, Example>>)[id];
    if (example?.kind !== 'accessibility') {
      throw new Error(`[storefront] "${id}" is not an accessibility example of @porsche-design-system/examples`);
    }
    return example;
  });
