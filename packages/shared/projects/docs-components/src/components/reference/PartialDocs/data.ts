import type { PartialName } from '@porsche-design-system/shared';
import type { Framework } from '@porsche-design-system/shared/models';
import { getAngularPartialExample } from './getAngularPartialExample';
import { getNextPartialExample } from './getNextPartialExample';
import { getReactPartialExample } from './getReactPartialExample';
import { getVanillaJsPartialExample } from './getVanillaJsPartialExample';
import { getVuePartialExample } from './getVuePartialExample';
import type { PartialCall, PartialLocation } from './PartialDocs';

/** What the usage of a partial is written for: every framework, and Next.js, whose usage differs from React's. */
export type PartialUsageFramework = Framework | 'next';

/** How a project calls a partial at build time and injects its output, for every framework and for Next.js. */
export const getPartialUsage = (
  name: PartialName,
  location: PartialLocation,
  partialCalls: PartialCall[]
): Record<PartialUsageFramework, string> => ({
  'vanilla-js': getVanillaJsPartialExample(name, location, partialCalls),
  angular: getAngularPartialExample(name, location, partialCalls),
  react: getReactPartialExample(name, location, partialCalls),
  vue: getVuePartialExample(name, location, partialCalls),
  next: getNextPartialExample(name),
});
