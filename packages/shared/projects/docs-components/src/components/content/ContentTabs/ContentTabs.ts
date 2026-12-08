import { defineMarkdownComponent, subheading } from '../../../renderer/define';

export type ContentTabProps = {
  /** Label of the tab, rendered in the tab bar. */
  label: string;
  children?: unknown;
};

/**
 * Single panel of a `ContentTabs` group. Only meaningful as a direct child of `ContentTabs`.
 *
 * In Markdown, its label as a heading, one level below the heading of the page it stands under, then its content.
 */
export const ContentTab = defineMarkdownComponent<ContentTabProps>('ContentTab', ({ label, children }, context) => [
  subheading([{ type: 'text', value: label }]),
  ...context.renderChildren(children),
]);

export type ContentTabsProps = {
  /** Accessible name of the tab bar; a page can contain several independent tab groups. */
  label: string;
  /** `ContentTab`s. */
  children?: unknown;
};

/**
 * Tab group for MDX content, switching between alternative variants of the same documentation step.
 *
 * In Markdown, every tab in order, each under its label as a heading. `label` only names the tab bar of the
 * Storefront.
 *
 * @example
 * ### Bundled binary
 *
 * Run the binary from the project where the package is installed.
 *
 * ### Manual symlink
 *
 * Create the link yourself.
 */
export const ContentTabs = defineMarkdownComponent<ContentTabsProps>('ContentTabs', ({ children }, context) =>
  context.renderChildren(children)
);
