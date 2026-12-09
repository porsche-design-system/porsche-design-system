import type { PartialUsageFramework } from './PartialDocs';

/** The language of the line of a usage that an alternative changes, for its code block. */
export const PARTIAL_LINE_LANGUAGES = {
  'vanilla-js': 'json',
  angular: 'ts',
  react: 'html',
  vue: 'ts',
  next: 'tsx',
} as const satisfies Record<PartialUsageFramework, string>;
