import type { PartialName } from '@porsche-design-system/shared';
import type { Framework } from '@porsche-design-system/shared/models';

export type PartialParam = {
  key: string;
  value: string | string[];
};

export type PartialCall = {
  params: PartialParam[];
  /** Names an alternative, e.g. `Force using China CDN`. The first call, the usage, has none. */
  comment?: string;
};

/** What the usage of a partial is written for: every framework, and Next.js, whose usage differs from React's. */
export type PartialUsageFramework = Framework | 'next';

/**
 * Another way to call a partial: what it is for, the call as the usage of each framework holds it, and the line of that
 * usage it is in, complete, so it replaces that line as it is.
 */
export type PartialAlternative = {
  name: string;
  call: Record<PartialUsageFramework, string>;
  line: Record<PartialUsageFramework, string>;
};

/** A partial as `PartialDocs` reads it: what the Storefront writes about it (`getPartialDocs`). */
export type DocsPartial = {
  name: PartialName;
  /** How a project calls the partial and injects its output, per framework, with one call, to copy as it is. */
  usage: Record<PartialUsageFramework, string>;
  /** The alternatives to the call of the usage. */
  alternatives: PartialAlternative[];
  /** The calls whose output the Storefront shows: the one of the usage, then those of the alternatives. */
  partialCalls: PartialCall[];
};

export type PartialDocsProps = {
  /** The partial, as the page gets it: `partial={getPartialDocs('getFontLinks', 'head', [{ params: [] }])}`. */
  partial: DocsPartial;
};

/** The language of the line of a usage that an alternative changes, for its code block. */
export const PARTIAL_LINE_LANGUAGES = {
  'vanilla-js': 'json',
  angular: 'ts',
  react: 'html',
  vue: 'ts',
  next: 'tsx',
} as const satisfies Record<PartialUsageFramework, string>;
