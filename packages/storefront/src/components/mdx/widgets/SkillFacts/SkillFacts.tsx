import {
  PTable,
  PTableBody,
  PTableCell,
  PTableHead,
  PTableHeadCell,
  PTableRow,
  PText,
} from '@porsche-design-system/components-react/ssr';
import type { SkillFacts as SkillFactsContract } from '@porsche-design-system/docs-components/widgets/SkillFacts';
import type { ReactComponentOf } from '@/models/docsComponents';

export const SkillFacts: ReactComponentOf<typeof SkillFactsContract> = ({
  caption,
  invocation,
  dependencies,
  reads,
  writes,
  executes,
}) => (
  <div className="my-fluid-md">
    <PTable caption={caption}>
      <PTableHead>
        <PTableRow>
          <PTableHeadCell>Aspect</PTableHeadCell>
          <PTableHeadCell>Detail</PTableHeadCell>
        </PTableRow>
      </PTableHead>
      <PTableBody>
        {[
          { aspect: 'Invocation', detail: invocation },
          { aspect: 'Dependencies', detail: dependencies },
          { aspect: 'Reads', detail: reads },
          { aspect: 'Writes', detail: writes },
          { aspect: 'Executes', detail: executes },
        ].map(({ aspect, detail }) => (
          <PTableRow key={aspect}>
            <PTableCell className="align-top whitespace-nowrap">{aspect}</PTableCell>
            <PTableCell className="min-w-40 align-top" multiline={true}>
              {detail}
            </PTableCell>
          </PTableRow>
        ))}
      </PTableBody>
    </PTable>
    <PText size="sm" color="contrast-medium" className="mt-static-sm max-w-(--max-width-prose)">
      Invocation comes from the skill's frontmatter and is honored by your AI coding tool. The rest is guidance the
      skill gives an agent, not a permission your tool enforces.
    </PText>
  </div>
);
