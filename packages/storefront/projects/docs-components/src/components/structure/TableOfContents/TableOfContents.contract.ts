export type TableOfContentsProps = {
  /** The `##` headings of the page, in order. */
  headings: string[];
  /** The prefix of the heading ids the links point to, as set on the `ComponentApi` that renders the headings. */
  headingIdPrefix?: string;
};
