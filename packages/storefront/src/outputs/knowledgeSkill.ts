import path from 'node:path';
import type { OutputDefinition } from '@porsche-design-system/docs-components/markdown';
import { type Framework, getSkillName } from '@porsche-design-system/shared/models';
import { getStorefrontUrl } from '../utils/storefrontUrl';
import { markdownOutput } from './markdown';

/**
 * The knowledge skill of a framework (`pds-knowledge-react`), which ships in the wrapper of that framework: the
 * Storefront's Markdown for one framework, as the references of the skill. It is read without the web, so its files
 * link each other relatively; what it has no file for leads to the Storefront of the release it describes.
 * `packages/storefront/projects/skills` writes it, and its `tests/specs/knowledge/__snapshots__/outputs/` list the
 * files it resolves to.
 */

/**
 * The Storefront of a release: `https://designsystem.porsche.com/v4.12.0`. Every release keeps its own, so a link
 * from a skill leads to the documentation of the version that is installed.
 */
export const getReleaseStorefrontUrl = (version: string): string => getStorefrontUrl('', `v${version}`);

/** @param version the release the skill describes, e.g. `4.12.0`. */
export const knowledgeSkillOutput = (framework: Framework, version: string) => {
  const storefront = markdownOutput(getReleaseStorefrontUrl(version));

  return {
    name: getSkillName('knowledge', framework),

    // One framework, so every page is one file, and the guides written for another framework are left out.
    frameworks: [framework],
    path: ({ route }) => `references/${route}.md`,

    // What has no counterpart in Markdown, or is too long for one file, has none in a skill either.
    exclude: storefront.exclude,
    linked: storefront.linked,

    examples: {
      pattern: (id) => `references/examples/${id}.md`,
      template: (id) => `references/examples/${id}.md`,
    },

    links: {
      file: (file, from) => path.posix.relative(path.posix.dirname(from), file),
      page: storefront.links.page,
      asset: storefront.links.asset,
    },
  } satisfies OutputDefinition;
};
