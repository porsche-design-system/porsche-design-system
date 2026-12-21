import path from 'node:path';
import type { OutputDefinition, OutputSources } from '@porsche-design-system/docs-components/markdown';
import { type Framework, getSkillName } from '@porsche-design-system/shared/models';
import { getHeadingAnchorId } from '../links';
import { getStorefrontUrl } from '../utils/storefrontUrl';
import { MARKDOWN_INDEX, markdownOutput } from './markdown';
import { getExamplePages, getPublicFiles, getSitemapSources } from './sitemapSources';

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

/** The index of a skill, which an agent reads when the skill is activated: its instructions, then its references. */
export const SKILL_INDEX = 'SKILL.md';

/**
 * The file of a page in a knowledge skill, from the root of the skill: `references/components/button/api.md` for
 * `components/button/api`. What is derived from data and names a page of the skill, as its index of deprecated APIs
 * does, names it by this.
 */
export const skillReference = (route: string): string => `references/${route}.md`;

/** The changelog of the package a skill ships in, from the root of the skill: `<package>/skills/<skill>/`. */
const PACKAGE_CHANGELOG = '../../CHANGELOG.md';

/**
 * @param version the release the skill describes, e.g. `4.12.0`.
 * @param instructions the MDX its `SKILL.md` starts with; the skills project holds it.
 */
export const knowledgeSkillOutput = (framework: Framework, version: string, instructions?: string) => {
  const storefront = markdownOutput(getReleaseStorefrontUrl(version));

  return {
    name: getSkillName('knowledge', framework),

    // One framework, so every page is one file, and the guides written for another framework are left out.
    frameworks: [framework],
    path: ({ route }) => skillReference(route),

    // What has no counterpart in Markdown has none in a skill either.
    exclude: storefront.exclude,

    // The changelog is too long for one file here too, but it ships with the package the skill is in, up to the
    // release that is installed.
    linked: {
      'news/changelog': {
        url: PACKAGE_CHANGELOG,
        description:
          'What every release up to the installed one added, changed, fixed, deprecated and removed, newest first: ' +
          'the `CHANGELOG.md` of the installed package.',
      },
    },

    examples: {
      pattern: (id) => `references/examples/${id}.md`,
      template: (id) => `references/examples/${id}.md`,
    },

    index: { path: SKILL_INDEX, introduction: instructions },

    links: {
      file: (file, from) => path.posix.relative(path.posix.dirname(from), file),
      page: storefront.links.page,
      asset: storefront.links.asset,
    },
  } satisfies OutputDefinition;
};

/**
 * The Storefront a skill is written from. The skills are built before the wrappers, and so before the Storefront: the
 * files it serves are those in `public/` that are tracked, the built pages of the examples, which its `prebuild`
 * copies there later, and the index of its Markdown.
 */
export const getKnowledgeSources = (): OutputSources => ({
  ...getSitemapSources(),
  files: [...getPublicFiles(), ...getExamplePages(), MARKDOWN_INDEX],
  headingAnchor: getHeadingAnchorId,
});
