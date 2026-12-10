import { componentMeta } from '@porsche-design-system/component-meta';
import type { TagName } from '@porsche-design-system/shared';
import { defineMarkdownComponent } from '../../../renderer/define';

export type ComponentStatusProps = {
  tagName: TagName;
};

/**
 * Marks a deprecated or experimental component next to its heading.
 *
 * In Markdown, the status in brackets, which joins the heading: `# Display (deprecated)`. Nothing for a stable
 * component.
 */
export const ComponentStatus = defineMarkdownComponent<ComponentStatusProps>('ComponentStatus', ({ tagName }) => {
  const { isDeprecated, isExperimental } = componentMeta[tagName];
  const status = [isDeprecated && 'deprecated', isExperimental && 'experimental'].filter(Boolean).join(', ');
  return status ? [{ type: 'text', value: `(${status})` }] : [];
});
