import type { TailwindUtility } from '@porsche-design-system/tailwindcss';

/** A utilities branch: a leaf, an array, or a nested record (e.g. the grid area tree). */
export type TailwindUtilityBranch =
  | TailwindUtility
  | TailwindUtilityBranch[]
  | { [key: string]: TailwindUtilityBranch };

export type TailwindUtilitiesTableProps = {
  utilities: TailwindUtilityBranch;
};
