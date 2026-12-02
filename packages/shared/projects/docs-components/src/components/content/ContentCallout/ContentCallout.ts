import type { IconName } from '@porsche-design-system/icons';
import { declareMarkdownComponent } from '../../../renderer/define';

export type ContentCalloutProps = {
  /**
   * Title of the callout; also names the landmark. Deliberately not a heading, so the page outline and its table of
   * contents keep matching the Markdown headings.
   */
  title: string;
  icon?: IconName;
  children?: unknown;
};

/** Highlighted section for MDX content, e.g. to promote a shortcut above the regular instructions. */
export const ContentCallout = declareMarkdownComponent<ContentCalloutProps>('ContentCallout');
