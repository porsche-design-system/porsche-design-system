import type { EmotionBranch } from '@porsche-design-system/emotion/meta';
import type { VanillaExtractBranch } from '@porsche-design-system/vanilla-extract/meta';
import { declareMarkdownComponent } from '../../../renderer/define';

export type StylesTableProps = {
  /**
   * A record of branches of the Emotion or vanilla-extract catalog, not its root, because pages pass sub-trees and ad-hoc
   * groups, e.g. `emotionMeta.color.background`.
   */
  meta: Record<string, EmotionBranch | VanillaExtractBranch>;
  /** The label of the column of the names; `JS` by default. */
  columnLabel?: string;
  /** Renders a leading color swatch column (for color variables). */
  showColorSwatch?: boolean;
  /** Renders the value of each style. */
  showValue?: boolean;
};
/** The Emotion and vanilla-extract styles. */
export const StylesTable = declareMarkdownComponent<StylesTableProps>('StylesTable');
