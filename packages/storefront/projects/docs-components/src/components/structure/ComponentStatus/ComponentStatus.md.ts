import { defineMarkdownComponent } from '../../../renderer/define';
import { type ComponentStatusProps, getComponentStatus } from './ComponentStatus.contract';

/**
 * Marks a deprecated or experimental component next to its heading.
 *
 * In Markdown, the status in brackets, which joins the heading: `# Display (deprecated)`. Nothing for a stable
 * component.
 */
export const ComponentStatus = defineMarkdownComponent<ComponentStatusProps>('ComponentStatus', ({ tagName }) => {
  const status = getComponentStatus(tagName);
  return status ? [{ type: 'text', value: `(${status})` }] : [];
});
