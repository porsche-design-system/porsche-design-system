import { declareMarkdownComponent } from '../../../renderer/define';
import type { PANGRAMS } from './data';

export type PangramProps = {
  lang: keyof typeof PANGRAMS;
};

/** A pangram in a script, in three font weights. */
export const Pangram = declareMarkdownComponent<PangramProps>('Pangram');
