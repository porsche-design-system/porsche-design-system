import path from 'node:path';
import { type Output, type OutputSources, resolveOutput } from '@porsche-design-system/docs-components/markdown';
import type { Framework } from '@porsche-design-system/shared';
import { getHeadingAnchorId } from '@/links';
import { outputFile } from '@/outputs/files';
import { getReleaseStorefrontUrl, knowledgeSkillOutput, SKILL_INDEX } from '@/outputs/knowledgeSkill';
import { MARKDOWN_INDEX } from '@/outputs/markdown';
import { indexSections } from '@/outputs/outputIndex';
import { getExamplePages, getPublicFiles, getSitemapSources } from '@/outputs/sitemapSources';
import { renderFrontmatter } from '../shared/frontmatter';
import type { SkillTree } from '../shared/skillTree';
import { localPorscheDesignSystemVersion } from '../shared/version';
import { collectDeprecations } from './deprecations/collect';
import { assertOutputReferences } from './deprecations/outputReferences';
import { renderDeprecationsReference } from './deprecations/reference';
import { ACTIVATION_DESCRIPTION, DEPRECATIONS_REFERENCE, renderDeprecationsSection, skillName } from './skillMd';

/**
 * The knowledge skill, built from the Storefront's Markdown: its pages for the framework of the skill, as its
 * definition places them (`knowledgeSkillOutput` in the Storefront's `src/outputs/`), and a `SKILL.md` that starts
 * with its instructions (`SKILL.mdx`) and lists every page. They are rendered by
 * `@porsche-design-system/docs-components`, as the Markdown next to the Storefront's HTML is, so the process needs its
 * hook: `node --import tsx --import @porsche-design-system/docs-components/register`.
 */

/** The instructions of the skill, which its `SKILL.md` starts with: MDX, so they link a page by its Storefront route. */
const INSTRUCTIONS = path.resolve(__dirname, 'SKILL.mdx');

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

/** How the references are laid out, with the first tab and the API of the first component as its example. */
const describeReferences = ({ index, pathOf }: Pick<Output, 'index' | 'pathOf'>): string[] => {
  const isApi = ({ route }: { route: string }): boolean => route.endsWith('/api');
  const tabs = index.flatMap(({ entries }) => entries).find(({ pages }) => pages?.some(isApi))?.pages;
  const api = tabs?.find(isApi);
  const example = tabs && api ? `, e.g. \`${pathOf(tabs[0])}\` and \`${pathOf(api)}\`` : '';
  return [
    'Every page of the documentation, by category. Each entry links a page, or its first tab and names its tabs, ' +
      `which are files next to each other: \`references/<page>/<tab>.md\`${example}. The code of a pattern or ` +
      'template is a file of its own, which the entry of its page links.',
    '',
    'Every file starts with YAML frontmatter: its `title` and `description`, the `url` of its page on the Storefront ' +
      'and the `version` of the Porsche Design System it describes. Pages with two or more sections start with a ' +
      'table of contents.',
  ];
};

/**
 * `SKILL.md`: the frontmatter that activates the skill, its instructions, where the index of deprecated APIs is, and
 * the references, listed as `llms.txt` lists the Storefront's Markdown. Its links are written from the root of the
 * skill, where it is.
 */
export const renderSkillMd = (output: Output, framework: Framework): string => {
  const instructions = output.introductionToMarkdown();
  if (!instructions) {
    throw new Error(`Output "${output.definition.name}": has no instructions to start its ${SKILL_INDEX} with.`);
  }
  return [
    renderFrontmatter({ name: skillName(framework), description: ACTIVATION_DESCRIPTION }),
    '',
    instructions.trimEnd(),
    '',
    '## Deprecations',
    '',
    renderDeprecationsSection(),
    '',
    '## References',
    '',
    ...describeReferences(output),
    ...indexSections(output, { depth: 3 }),
    '',
  ].join('\n');
};

/**
 * Writes the skill into its tree and returns what its definition resolved to: a file for every page and example, the
 * index of deprecated APIs, which is derived from the meta packages and names the pages that document a replacement,
 * and `SKILL.md`. A broken link fails here, a link to another file of the skill included. The tree names the wrapper
 * of its framework where a page names the wrappers of all of them (`resolveFrameworkPlaceholder`).
 */
export const writeKnowledgeSkill = async (tree: SkillTree, sources: OutputSources): Promise<Output> => {
  const version = localPorscheDesignSystemVersion;
  const definition = knowledgeSkillOutput(tree.framework, version, INSTRUCTIONS);
  const output = await resolveOutput(definition, sources, { version });

  for (const file of output.files) {
    tree.write(file.path, outputFile(output, file, { storefrontUrl: getReleaseStorefrontUrl(version), version }));
  }
  const deprecations = collectDeprecations();
  assertOutputReferences(deprecations, output);
  tree.write(
    DEPRECATIONS_REFERENCE,
    renderDeprecationsReference(deprecations, tree.framework, (reference) =>
      definition.links.file(reference, DEPRECATIONS_REFERENCE)
    )
  );
  tree.write(SKILL_INDEX, renderSkillMd(output, tree.framework));
  return output;
};
