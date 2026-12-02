import { declareMarkdownComponent } from '../../../renderer/define';

export type FrameworkTabsProps = {
  /** Additionally offers a Next tab, for content that has a Next.js specific variant. */
  next?: boolean;
  /**
   * Accessible name of the tab bar; must name what the selection applies to, since a page can carry several framework
   * tab bars.
   */
  label: string;
  className?: string;
};

/** The selector of the framework every framework-aware component on the page follows. */
export const FrameworkTabs = declareMarkdownComponent<FrameworkTabsProps>('FrameworkTabs');
