import { declareMarkdownComponent } from '../../../renderer/define';

export type SkillFactsProps = {
  /** Accessible name of the table, e.g. `Knowledge Skill facts`. */
  caption: string;
  /** Whether an agent may start the skill on its own, or only a user can. */
  invocation: unknown;
  /** Other skills the skill needs to do its job, or that it needs none. */
  dependencies: unknown;
  reads: unknown;
  writes: unknown;
  executes: unknown;
};

/**
 * Scannable summary of what a skill is allowed to do, on every skill page, so the same aspects can be compared across
 * skills. The values are written per page rather than derived from the generated `SKILL.md`, because only some of them
 * exist as frontmatter.
 */
export const SkillFacts = declareMarkdownComponent<SkillFactsProps>('SkillFacts');
