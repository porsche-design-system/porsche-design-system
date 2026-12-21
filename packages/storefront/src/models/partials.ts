import type { PartialName } from '@porsche-design-system/shared';

export type {
  DocsPartial,
  PartialCall,
  PartialParam,
} from '@porsche-design-system/docs-components/reference/PartialDocs/contract';

/** Where the output of a partial goes in the document. */
export type PartialLocation = 'head' | 'body';

export type Partials = PartialName;
