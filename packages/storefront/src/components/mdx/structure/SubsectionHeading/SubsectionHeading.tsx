import type { SubsectionHeading as SubsectionHeadingContract } from '@porsche-design-system/docs-components/structure/SubsectionHeading';
import type { ReactComponentOf } from '@/models/docsComponents';
import { H3Anchored } from '../../elements/Typography';

/** A `###` heading with an anchor. */
export const SubsectionHeading: ReactComponentOf<typeof SubsectionHeadingContract> = ({ children }) => (
  <H3Anchored>{children}</H3Anchored>
);
