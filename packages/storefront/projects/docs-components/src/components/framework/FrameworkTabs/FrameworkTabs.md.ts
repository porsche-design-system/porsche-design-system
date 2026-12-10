import { defineMarkdownComponent } from '../../../renderer/define';
import type { FrameworkTabsProps } from './FrameworkTabs.contract';

/**
 * The selector of the framework every framework-aware component on the page follows.
 *
 * In Markdown, nothing: a page that differs per framework is written once for each, and its frontmatter names the
 * framework.
 */
export const FrameworkTabs = defineMarkdownComponent<FrameworkTabsProps>('FrameworkTabs', () => []);
