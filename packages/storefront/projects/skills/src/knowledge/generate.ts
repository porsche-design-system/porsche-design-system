import { describeOutput, type OutputSources } from '@porsche-design-system/docs-components/markdown';
import type { SkillGenerator } from '../shared/generation';
import { SkillTree } from '../shared/skillTree';
import { writeKnowledgeSkill } from './write';

type KnowledgeInputs = { sources: OutputSources };

/**
 * Writes the tree of the knowledge skill, an output of the Storefront's Markdown (`write.ts`), and returns what its
 * definition resolved to. The pages are injected because reading them once serves every framework.
 */
export const generateKnowledgeSkill: SkillGenerator<KnowledgeInputs> = async (root, framework, { sources }) => {
  const tree = new SkillTree(root, framework);
  tree.reset();
  return describeOutput(await writeKnowledgeSkill(tree, sources));
};
