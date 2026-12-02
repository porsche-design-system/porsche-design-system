import { declareMarkdownComponent } from '../../../renderer/define';

export type ContentTabProps = {
  /** Label of the tab, rendered in the tab bar. */
  label: string;
  children?: unknown;
};

/** Single panel of a `ContentTabs` group. Only meaningful as a direct child of `ContentTabs`. */
export const ContentTab = declareMarkdownComponent<ContentTabProps>('ContentTab');

export type ContentTabsProps = {
  /** Accessible name of the tab bar; a page can contain several independent tab groups. */
  label: string;
  /** `ContentTab`s. */
  children?: unknown;
};

/** Tab group for MDX content, switching between alternative variants of the same documentation step. */
export const ContentTabs = declareMarkdownComponent<ContentTabsProps>('ContentTabs');
