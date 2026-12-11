import type { IconName } from '@porsche-design-system/icons';

export type ContentCalloutProps = {
  /**
   * Title of the callout; also names the landmark. Deliberately not a heading, so the page outline and its table of
   * contents keep matching the Markdown headings.
   */
  title: string;
  icon?: IconName;
  children?: unknown;
};
