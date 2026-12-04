import type { ComponentMeta } from '@porsche-design-system/component-meta';
import { declareMarkdownComponent } from '../../../renderer/define';

export type ComponentApiProps = {
  api: ComponentMeta;
  /** Lists the sections of the API above it. */
  showTableOfContents?: boolean;
};
/** Props, events, slots and CSS variables of a component. */
export const ComponentApi = declareMarkdownComponent<ComponentApiProps>('ComponentApi');
