export type ContentTabProps = {
  /** Label of the tab, rendered in the tab bar. */
  label: string;
  children?: unknown;
};

export type ContentTabsProps = {
  /** Accessible name of the tab bar; a page can contain several independent tab groups. */
  label: string;
  /** `ContentTab`s. */
  children?: unknown;
};
