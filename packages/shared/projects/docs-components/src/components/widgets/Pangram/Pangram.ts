import { defineMarkdownComponent } from '../../../renderer/define';
import type { PANGRAMS } from './data';

export type PangramProps = {
  lang: keyof typeof PANGRAMS;
};

/**
 * A pangram in a script, in three font weights.
 *
 * In Markdown, nothing: the pangram shows how a font looks, which Markdown can't, and the text around it names the
 * script and its fonts.
 */
export const Pangram = defineMarkdownComponent<PangramProps>('Pangram', () => []);
