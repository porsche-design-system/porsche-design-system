import { defineMarkdownComponent } from '../../../renderer/define';

export type PromptBoxProps = {
  /** Prompt text to display and copy. */
  children: string;
  className?: string;
};

/**
 * Ready-to-use agent prompt, with a copy button.
 *
 * In Markdown, the prompt as a code block of plain text, so it is told apart from the text around it and copied as it
 * is. `className` only affects the Storefront.
 *
 * @example
 * ```text
 * Set up the bundled Porsche Design System Agent Skills for this repository.
 * ```
 */
export const PromptBox = defineMarkdownComponent<PromptBoxProps>('PromptBox', ({ children }) => [
  { type: 'code', lang: 'text', value: children.trim() },
]);
