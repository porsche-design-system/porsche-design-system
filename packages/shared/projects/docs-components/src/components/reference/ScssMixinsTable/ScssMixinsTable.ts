import type { ScssMixin } from '@porsche-design-system/scss';
import { declareMarkdownComponent } from '../../../renderer/define';

export type ScssMixinsTableProps = {
  /** A flat list of scss mixin meta entries to render. */
  mixins: ScssMixin[];
};
/** SCSS mixins. */
export const ScssMixinsTable = declareMarkdownComponent<ScssMixinsTableProps>('ScssMixinsTable');
