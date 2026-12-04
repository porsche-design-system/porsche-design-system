import type { FlagName } from '@porsche-design-system/flags';
import { defineMarkdownComponent } from '../../../renderer/define';

export type FlagProps = {
  name: FlagName;
};

/**
 * A decorative flag in front of a heading or text, sized like the text around it.
 *
 * In Markdown, nothing: the flag is decorative, and the text next to it names what it stands for.
 */
export const Flag = defineMarkdownComponent<FlagProps>('Flag', () => []);
