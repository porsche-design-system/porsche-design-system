import type { ColorSchemeClassMeta } from '@porsche-design-system/stylesheets/meta';
import { declareMarkdownComponent } from '../../../renderer/define';

export type ColorSchemeClassesTableProps = {
  classes: ColorSchemeClassMeta[];
};
/** The color scheme classes of the stylesheets. */
export const ColorSchemeClassesTable =
  declareMarkdownComponent<ColorSchemeClassesTableProps>('ColorSchemeClassesTable');
