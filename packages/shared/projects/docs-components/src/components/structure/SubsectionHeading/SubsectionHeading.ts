import { declareMarkdownComponent } from '../../../renderer/define';

export type SubsectionHeadingProps = {
  children?: unknown;
};

/** A `###` heading a `TableOfContents` links to, which the plain Markdown `###` is not: it has no anchor. */
export const SubsectionHeading = declareMarkdownComponent<SubsectionHeadingProps>('SubsectionHeading');
