import type { DocsPartial, PartialCall, PartialLocation, Partials } from '@/models/partials';
import { formatPartialCall } from '@/utils/partials/formatPartialParams';
import { getAngularPartialExample, getAngularPartialLine } from '@/utils/partials/getAngularPartialExample';
import { getNextPartialCall, getNextPartialExample, getNextPartialLine } from '@/utils/partials/getNextPartialExample';
import { getReactPartialExample, getReactPartialLine } from '@/utils/partials/getReactPartialExample';
import {
  getVanillaJsPartialCall,
  getVanillaJsPartialExample,
  getVanillaJsPartialLine,
} from '@/utils/partials/getVanillaJsPartialExample';
import { getVuePartialExample, getVuePartialLine } from '@/utils/partials/getVuePartialExample';

/**
 * What a page passes to `PartialDocs`: how a project calls a partial at build time and injects its output, for every
 * framework and for Next.js, and the alternatives to that call.
 *
 * @param partialCalls the first is the usage, which holds this call only, so it can be copied as it is. Each further
 * one is an alternative, named by its `comment`: the call as the usage of each framework holds it, and the line of that
 * usage it is in, complete. The two differ most for vanilla-js, whose call sits in a script of `package.json` with
 * escaped quotes; Next.js passes a `format` too.
 */
export const getPartialDocs = (name: Partials, location: PartialLocation, partialCalls: PartialCall[]): DocsPartial => {
  const [usage, ...alternatives] = partialCalls;
  if (!usage) {
    throw new Error(`[storefront] the docs of "${name}" need a call to show as its usage.`);
  }

  return {
    name,
    partialCalls,
    usage: {
      'vanilla-js': getVanillaJsPartialExample(name, location, usage.params),
      angular: getAngularPartialExample(name, location, usage.params),
      react: getReactPartialExample(name, location, usage.params),
      vue: getVuePartialExample(name, location, usage.params),
      next: getNextPartialExample(name, usage.params),
    },
    alternatives: alternatives.map(({ comment, params }) => {
      if (!comment) {
        throw new Error(`[storefront] the docs of "${name}": an alternative needs a \`comment\` that names it.`);
      }
      return {
        name: comment,
        call: {
          'vanilla-js': getVanillaJsPartialCall(name, params),
          angular: formatPartialCall(name, params),
          react: formatPartialCall(name, params),
          vue: formatPartialCall(name, params),
          next: getNextPartialCall(name, params),
        },
        line: {
          'vanilla-js': getVanillaJsPartialLine(name, params),
          angular: getAngularPartialLine(name, params),
          react: getReactPartialLine(name, params),
          vue: getVuePartialLine(name, params),
          next: getNextPartialLine(name, params),
        },
      };
    }),
  };
};
