import { type Output, type OutputSources, resolveOutput } from '@porsche-design-system/docs-components/markdown';
import { getHeadingAnchorId } from '@/links';
import { outputFile } from '@/outputs/files';
import { getReleaseStorefrontUrl, knowledgeSkillOutput } from '@/outputs/knowledgeSkill';
import { MARKDOWN_INDEX } from '@/outputs/markdown';
import { getExamplePages, getPublicFiles, getSitemapSources } from '@/outputs/sitemapSources';
import type { SkillTree } from '../shared/skillTree';
import { localPorscheDesignSystemVersion } from '../shared/version';

/**
 * The references of the knowledge skill: the Storefront's pages as Markdown, for the framework of the skill, as its
 * definition places them (`knowledgeSkillOutput` in the Storefront's `src/outputs/`). They are rendered by
 * `@porsche-design-system/docs-components`, as the Markdown next to the Storefront's HTML is, so the process needs its
 * hook: `node --import tsx --import @porsche-design-system/docs-components/register`.
 */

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

/**
 * Writes every file the definition of the skill resolves to into its tree, and returns what it resolved to. A broken
 * link fails here, a link to another file of the skill included. The tree names the wrapper of its framework where a
 * page names the wrappers of all of them (`resolveFrameworkPlaceholder`).
 */
export const writeKnowledgeReferences = async (tree: SkillTree, sources: OutputSources): Promise<Output> => {
  const version = localPorscheDesignSystemVersion;
  const output = await resolveOutput(knowledgeSkillOutput(tree.framework, version), sources, { version });

  for (const file of output.files) {
    tree.write(file.path, outputFile(output, file, { storefrontUrl: getReleaseStorefrontUrl(version), version }));
  }
  return output;
};
