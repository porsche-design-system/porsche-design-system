import fs from 'node:fs';
import path from 'node:path';
import { FRAMEWORKS } from '@porsche-design-system/shared';
import { SKILL_GENERATORS, type StorefrontInputs } from '../src/generators';
import { getKnowledgeSources } from '../src/knowledge/write';
import { SKILL_IDS } from '../src/registry';
import {
  SKILL_DESCRIPTIONS_DIR,
  stagedFrameworkDir,
  stagedSkillDescription,
  stagedSkillDir,
} from '../src/shared/skillTree';

/**
 * Builds every registered skill's tree for every framework into `SKILL_STAGING_DIR`, from where each
 * wrapper's build stages its own copy. The knowledge skill is rendered from the pages of the Storefront by
 * `@porsche-design-system/docs-components`, as the Markdown next to its HTML is, so this script is started with its
 * hook: `node --import tsx --import @porsche-design-system/docs-components/register`.
 *
 * It runs before the wrappers are built, so nothing it renders may need one
 * (`tests/specs/gates/wrapperFree.spec.ts`).
 */

const REPO_ROOT = path.resolve(__dirname, '../../../../..');

const main = async (): Promise<void> => {
  const inputs: StorefrontInputs = { sources: getKnowledgeSources() };
  fs.rmSync(path.resolve(REPO_ROOT, SKILL_DESCRIPTIONS_DIR), { recursive: true, force: true });

  for (const framework of FRAMEWORKS) {
    fs.rmSync(path.resolve(REPO_ROOT, stagedFrameworkDir(framework)), { recursive: true, force: true });

    for (const skillId of SKILL_IDS) {
      const relativeRoot = stagedSkillDir(skillId, framework);
      const description = await SKILL_GENERATORS[skillId](path.resolve(REPO_ROOT, relativeRoot), framework, inputs);
      if (description) {
        const file = path.resolve(REPO_ROOT, stagedSkillDescription(skillId, framework));
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, description);
      }
      console.log(`Wrote ${skillId} skill tree → ${relativeRoot}`);
    }
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
