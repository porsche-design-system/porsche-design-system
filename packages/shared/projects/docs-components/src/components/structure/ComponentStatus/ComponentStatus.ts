import type { TagName } from '@porsche-design-system/shared';
import { declareMarkdownComponent } from '../../../renderer/define';

export type ComponentStatusProps = {
  tagName: TagName;
};

/** Marks a deprecated or experimental component next to its heading. */
export const ComponentStatus = declareMarkdownComponent<ComponentStatusProps>('ComponentStatus');
