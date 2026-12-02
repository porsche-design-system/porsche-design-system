import { declareMarkdownComponent } from '../../../renderer/define';

export type CodeProps = {
  /** `nowrap` keeps the code on one line, `value` marks a value that isn't meant to be selected. */
  variant?: 'nowrap' | 'value';
  children?: unknown;
};

/** Inline code that doesn't wrap, or a value that isn't selectable. */
export const Code = declareMarkdownComponent<CodeProps>('Code');
