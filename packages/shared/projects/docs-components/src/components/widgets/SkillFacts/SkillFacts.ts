import type { PhrasingContent, TableCell, TableRow } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import { SKILL_FACTS_ASPECTS, SKILL_FACTS_NOTE } from './data';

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

const cell = (children: PhrasingContent[]): TableCell => ({ type: 'tableCell', children });

const row = (...cells: PhrasingContent[][]): TableRow => ({ type: 'tableRow', children: cells.map(cell) });

const text = (value: string): PhrasingContent[] => [{ type: 'text', value }];

/**
 * Scannable summary of what a skill is allowed to do, on every skill page, so the same aspects can be compared across
 * skills. The values are written per page rather than derived from the generated `SKILL.md`, because only some of them
 * exist as frontmatter.
 *
 * In Markdown, a table of the aspects and their details, then the note on which of them a tool enforces. `caption`
 * only names the table of the Storefront.
 *
 * @example
 * | Aspect       | Detail                 |
 * | ------------ | ---------------------- |
 * | Invocation   | Automatic or explicit. |
 * | Dependencies | None.                  |
 *
 * Invocation comes from the skill's frontmatter and is honored by your AI coding tool. …
 */
export const SkillFacts = defineMarkdownComponent<SkillFactsProps>('SkillFacts', (props, { renderChildren }) => {
  /** A detail is a sentence, written as text or as JSX: the content of its paragraph. */
  const detail = (value: unknown): PhrasingContent[] =>
    renderChildren(value).flatMap((block) =>
      block.type === 'paragraph' ? block.children : [block as PhrasingContent]
    );

  return [
    {
      type: 'table',
      children: [
        row(text('Aspect'), text('Detail')),
        ...SKILL_FACTS_ASPECTS.map(({ prop, aspect }) => row(text(aspect), detail(props[prop]))),
      ],
    },
    { type: 'paragraph', children: text(SKILL_FACTS_NOTE) },
  ];
});
