import { DEPRECATIONS_REFERENCE } from '@skills/knowledge/skillMd';
import { describeSkillTreeDrift } from '../../helpers/skillTreeDrift';

/**
 * What the skill holds that is not a page of the Storefront: its `SKILL.md` and the index of deprecated APIs. What
 * each page holds is snapshotted by the Storefront, which writes the same pages next to its HTML
 * (`markdownOutput.spec.ts`), and which pages the skill has by `knowledgeSkill.spec.ts`.
 */
describeSkillTreeDrift('knowledge', (file) => file === 'SKILL.md' || file === DEPRECATIONS_REFERENCE);
