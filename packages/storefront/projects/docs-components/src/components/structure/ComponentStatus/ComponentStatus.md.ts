import { componentMeta } from '@porsche-design-system/component-meta';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { ComponentStatusProps } from './ComponentStatus.contract';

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
