import { componentMeta } from '@porsche-design-system/component-meta';
import type { TagName } from '@porsche-design-system/shared';

export type ComponentStatusProps = {
  tagName: TagName;
};

/** What a component is next to stable, in words: `deprecated`, `experimental`. Nothing for a stable component. */
export const getComponentStatus = (tagName: ComponentStatusProps['tagName']): string | undefined => {
  const { isDeprecated, isExperimental } = componentMeta[tagName];
  return [isDeprecated && 'deprecated', isExperimental && 'experimental'].filter(Boolean).join(', ') || undefined;
};
