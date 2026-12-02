import type { PartialName } from '@porsche-design-system/shared';
import { declareMarkdownComponent } from '../../../renderer/define';

export type PartialLocation = 'head' | 'body';

export type PartialParam = {
  key: string;
  value: string | string[];
};

export type PartialCall = {
  params: PartialParam[];
  comment?: string;
};

export type PartialDocsProps = {
  name: PartialName;
  /** Where the partial's output goes in the document. */
  location: PartialLocation;
  /** The calls to show, each with its output. */
  partialCalls: PartialCall[];
};
/** The usage and output of a partial, per framework. */
export const PartialDocs = declareMarkdownComponent<PartialDocsProps>('PartialDocs');
