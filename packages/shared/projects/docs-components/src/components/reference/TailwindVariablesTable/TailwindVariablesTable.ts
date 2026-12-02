import type { TailwindThemeVariable } from '@porsche-design-system/tailwindcss';
import { declareMarkdownComponent } from '../../../renderer/define';

export type TailwindVariablesTableProps = {
  /** A flat list or a record of Tailwind theme variable meta entries to render. */
  variables: TailwindThemeVariable[] | Record<string, TailwindThemeVariable>;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
};
/** Tailwind CSS theme variables. */
export const TailwindVariablesTable = declareMarkdownComponent<TailwindVariablesTableProps>('TailwindVariablesTable');
