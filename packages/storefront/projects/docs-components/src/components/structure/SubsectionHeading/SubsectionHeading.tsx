import type { ReactProps } from '../../../react';
import { H3Anchored } from '../../elements/Typography';
import type { SubsectionHeadingProps } from './SubsectionHeading.contract';

/** A `###` heading with an anchor. */
export const SubsectionHeading = ({ children }: ReactProps<SubsectionHeadingProps>) => (
  <H3Anchored>{children}</H3Anchored>
);
