import { defineMarkdownComponent } from '../../../renderer/define';
import { getElementInternalsTagNames } from './ElementInternalsComponents.contract';

/**
 * The components that take part in forms through `ElementInternals`.
 *
 * In Markdown, inline code per tag name, separated by commas, within the sentence that uses it.
 *
 * @example
 * `p-checkbox`, `p-input-text`, `p-select`
 */
export const ElementInternalsComponents = defineMarkdownComponent<object>('ElementInternalsComponents', () =>
  getElementInternalsTagNames().flatMap((tagName, index) => [
    ...(index > 0 ? [{ type: 'text' as const, value: ', ' }] : []),
    { type: 'inlineCode' as const, value: tagName },
  ])
);
