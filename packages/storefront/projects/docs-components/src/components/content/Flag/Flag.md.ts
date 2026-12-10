import { defineMarkdownComponent } from '../../../renderer/define';
import type { FlagProps } from './Flag.contract';

/**
 * A decorative flag in front of a heading or text, sized like the text around it.
 *
 * In Markdown, nothing: the flag is decorative, and the text next to it names what it stands for.
 */
export const Flag = defineMarkdownComponent<FlagProps>('Flag', () => []);
