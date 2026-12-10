import {
  PTable,
  PTableBody,
  PTableCell,
  PTableHead,
  PTableHeadCell,
  PTableRow,
  PText,
} from '@porsche-design-system/components-react/ssr';
import type { ReactProps } from '../../../react';
import type { SkillFactsProps } from './SkillFacts.contract';
import { SKILL_FACTS_ASPECTS, SKILL_FACTS_NOTE } from './SkillFacts.contract';

export const SkillFacts = ({ caption, ...details }: ReactProps<SkillFactsProps>) => (
  <div className="my-fluid-md">
    <PTable caption={caption}>
      <PTableHead>
        <PTableRow>
          <PTableHeadCell>Aspect</PTableHeadCell>
          <PTableHeadCell>Detail</PTableHeadCell>
        </PTableRow>
      </PTableHead>
      <PTableBody>
        {SKILL_FACTS_ASPECTS.map(({ prop, aspect }) => (
          <PTableRow key={aspect}>
            <PTableCell className="align-top whitespace-nowrap">{aspect}</PTableCell>
            <PTableCell className="min-w-40 align-top" multiline={true}>
              {details[prop]}
            </PTableCell>
          </PTableRow>
        ))}
      </PTableBody>
    </PTable>
    <PText size="sm" color="contrast-medium" className="mt-static-sm max-w-(--max-width-prose)">
      {SKILL_FACTS_NOTE}
    </PText>
  </div>
);
