import { defineMarkdownComponent } from '../../../renderer/define';
import type { FrameworkOnlyProps } from './FrameworkOnly.contract';

/**
 * Content written for some frameworks, such as the rules of how to write a component in React. On the Storefront it is
 * shown while one of them is selected, so a page that shows it offers `FrameworkTabs` above it.
 *
 * In Markdown, the content, in the Markdown of those frameworks only.
 */
export const FrameworkOnly = defineMarkdownComponent<FrameworkOnlyProps>(
  'FrameworkOnly',
  ({ frameworks, children }, { framework, renderChildren }) =>
    frameworks.includes(framework) ? renderChildren(children) : []
);
