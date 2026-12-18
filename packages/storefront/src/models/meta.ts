import type { ComponentMeta } from '@porsche-design-system/component-meta';
import type { HTMLTagOrComponent } from '@porsche-design-system/story-generator';
import type { ComponentType } from 'react';
import type { ComponentAccessibilityMeta } from '@/models/accessibilityMeta';

/** `p-select` → `components/select`: where the examples of a component live, below `@porsche-design-system/examples`. */
export type ComponentExamplesPath<Tag extends HTMLTagOrComponent> = Tag extends `p-${infer Name}`
  ? `components/${Name}`
  : never;

/**
 * Aggregated meta for a component documentation page: what its pages share. The examples a page shows are not part of
 * it; a page imports them by their id from `@porsche-design-system/examples`.
 *
 * Authors should declare the value with `satisfies ComponentDocsMeta<'p-xxx'>`, which checks that every id of an
 * accessibility example belongs to the component.
 */
export type ComponentDocsMeta<Tag extends HTMLTagOrComponent> = {
  // MDX document introducing the component's purpose and primary use cases.
  introduction: ComponentType;
  // Accessibility considerations specific to this component: overview prose, anti-pattern/recommended integration
  // example pairs by id, and test-support prose.
  accessibility: ComponentAccessibilityMeta<Tag>;
  // Optional supplementary notes (e.g. migration hints, edge cases).
  notes?: Record<string, { name: string; description: ComponentType }>;
  // Full API reference: props, slots, events and CSS variables.
  api: ComponentMeta;
};
