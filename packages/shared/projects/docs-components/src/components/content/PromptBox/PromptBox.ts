import { declareMarkdownComponent } from '../../../renderer/define';

export type PromptBoxProps = {
  /** Prompt text to display and copy. */
  children: string;
  className?: string;
};

/** Ready-to-use agent prompt, with a copy button. */
export const PromptBox = declareMarkdownComponent<PromptBoxProps>('PromptBox');
