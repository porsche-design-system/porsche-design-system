import { type Framework, type FrameworkSuffix, frameworkSuffixMap } from './framework';

/**
 * Every distributed skill.
 *
 * Audit skills are named per subject rather than as one `audit`, so each stays small enough to run
 * end to end on a large project and `pds-audit-<framework>` remains free for a future skill that
 * composes them.
 */
export const SKILL_IDS = ['knowledge', 'audit-deprecations'] as const;
export type SkillId = (typeof SKILL_IDS)[number];

/**
 * Canonical name of a skill for one wrapper — `pds-<skill>-<framework suffix>`, e.g. `pds-knowledge-js`. It is both the distributed
 * directory name (`skills/pds-knowledge-react`) and the `name` in the generated SKILL.md frontmatter,
 * so a project depending on more than one wrapper gets a distinct entry per package instead of all
 * four fighting over one `.agents/skills/…` directory. Never varies by version.
 */
export const getSkillName = <TSkillId extends SkillId, TFramework extends Framework>(
  skillId: TSkillId,
  framework: TFramework
): `pds-${TSkillId}-${FrameworkSuffix<TFramework>}` => `pds-${skillId}-${frameworkSuffixMap[framework]}`;
