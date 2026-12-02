import type { TailwindUtility } from '@porsche-design-system/tailwindcss';
import { declareMarkdownComponent } from '../../../renderer/define';

/** A utilities branch: a leaf, an array, or a nested record (e.g. the grid area tree). */
export type TailwindUtilityBranch =
  | TailwindUtility
  | TailwindUtilityBranch[]
  | { [key: string]: TailwindUtilityBranch };

export type TailwindUtilitiesTableProps = {
  utilities: TailwindUtilityBranch;
};
/** Tailwind CSS `@utility` classes. */
export const TailwindUtilitiesTable = declareMarkdownComponent<TailwindUtilitiesTableProps>('TailwindUtilitiesTable');
