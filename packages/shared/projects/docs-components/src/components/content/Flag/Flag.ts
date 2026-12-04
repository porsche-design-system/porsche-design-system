import type { FlagName } from '@porsche-design-system/flags';
import { declareMarkdownComponent } from '../../../renderer/define';

export type FlagProps = {
  name: FlagName;
};

/** A decorative flag in front of a heading or text, sized like the text around it. */
export const Flag = declareMarkdownComponent<FlagProps>('Flag');
