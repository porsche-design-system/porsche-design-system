import fs from 'node:fs';
import path from 'node:path';
import { describeOutput } from '@porsche-design-system/docs-components/markdown';
import { FRAMEWORKS } from '@porsche-design-system/shared';
import { getKnowledgeSources, writeKnowledgeReferences } from '../src/knowledge/references';
import { previewOutputDescription, previewSkillDir, SKILL_PREVIEW_DIR, SkillTree } from '../src/shared/skillTree';

/**
 * Builds the references of the knowledge skill from the Storefront's Markdown, for every framework, into
 * `SKILL_PREVIEW_DIR`: next to the skill `build-skills.ts` stages, which the wrappers ship until this one replaces it
 * (#4941). It runs where `build-skills.ts` does, before the wrappers are built, so nothing it renders may need one.
 */

const REPO_ROOT = path.resolve(__dirname, '../../../../..');

const main = async (): Promise<void> => {
  fs.rmSync(path.resolve(REPO_ROOT, SKILL_PREVIEW_DIR), { recursive: true, force: true });
  const sources = getKnowledgeSources();

  for (const framework of FRAMEWORKS) {
    const relativeRoot = previewSkillDir('knowledge', framework);
    const tree = new SkillTree(path.resolve(REPO_ROOT, relativeRoot), framework);
    tree.reset();
    const output = await writeKnowledgeReferences(tree, sources);

    const description = path.resolve(REPO_ROOT, previewOutputDescription('knowledge', framework));
    fs.mkdirSync(path.dirname(description), { recursive: true });
    fs.writeFileSync(description, describeOutput(output));
    console.log(`Wrote ${output.files.length} references of the knowledge skill → ${relativeRoot}`);
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
