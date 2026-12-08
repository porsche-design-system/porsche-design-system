import type { Framework } from '@porsche-design-system/shared/models';
import type { RootContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { DocsAccessibilityExample } from '../types';

export type A11yIntegrationExamplesProps = {
  /** The accessibility examples of the component, in their order: `getAccessibilityExamples(buttonMeta.accessibility.examples)`. */
  examples: DocsAccessibilityExample[];
};

/** The snippets are markup without a component around it: a template in Angular and Vue, JSX in React. */
const SNIPPET_LANGUAGES = {
  'vanilla-js': 'html',
  angular: 'html',
  react: 'tsx',
  vue: 'html',
} as const satisfies Record<Framework, string>;

/**
 * The accessibility examples of a component, each an anti-pattern and its recommendation, under their heading.
 *
 * In Markdown, the heading `## Integration examples`, which the table of contents of the page names, then each example
 * under its title: the anti-pattern and the recommendation as code blocks for the framework being written. Nothing
 * without examples.
 *
 * @example
 * ## Integration examples
 *
 * ### Icon-only button without accessible name
 *
 * ❌ Anti-pattern
 *
 * ```tsx
 * <PButton icon="close" hideLabel={true} />
 * ```
 *
 * ✅ Recommended
 *
 * ```tsx
 * <PButton icon="close" hideLabel={true}>Close dialog</PButton>
 * ```
 */
export const A11yIntegrationExamples = defineMarkdownComponent<A11yIntegrationExamplesProps>(
  'A11yIntegrationExamples',
  ({ examples }, { framework }) => {
    if (examples.length === 0) {
      return [];
    }
    const snippet = (label: string, code: string): RootContent[] => [
      { type: 'paragraph', children: [{ type: 'text', value: label }] },
      { type: 'code', lang: SNIPPET_LANGUAGES[framework], value: code },
    ];
    return [
      { type: 'heading', depth: 2, children: [{ type: 'text', value: 'Integration examples' }] },
      ...examples.flatMap(({ title, antiPattern, recommended }): RootContent[] => [
        { type: 'heading', depth: 3, children: [{ type: 'text', value: title }] },
        ...snippet('❌ Anti-pattern', antiPattern[framework]),
        ...snippet('✅ Recommended', recommended[framework]),
      ]),
    ];
  }
);
