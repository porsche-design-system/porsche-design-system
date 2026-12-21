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

/** The aspects every skill page states, in their order, by the prop that holds each. */
export const SKILL_FACTS_ASPECTS = [
  { prop: 'invocation', aspect: 'Invocation' },
  { prop: 'dependencies', aspect: 'Dependencies' },
  { prop: 'reads', aspect: 'Reads' },
  { prop: 'writes', aspect: 'Writes' },
  { prop: 'executes', aspect: 'Executes' },
] as const;

/** What the facts are worth: which of them a tool enforces. */
export const SKILL_FACTS_NOTE =
  "Invocation comes from the skill's frontmatter and is honored by your AI coding tool. The rest is guidance the skill gives an agent, not a permission your tool enforces.";
