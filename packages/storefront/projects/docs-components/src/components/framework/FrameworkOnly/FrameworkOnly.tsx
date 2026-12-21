import type { ReactProps } from '../../../react';
import { FrameworkContent } from '../FrameworkContent';
import type { FrameworkOnlyProps } from './FrameworkOnly.contract';

/** Shown while one of its frameworks is selected. */
export const FrameworkOnly = ({ frameworks, children }: ReactProps<FrameworkOnlyProps>) => (
  <FrameworkContent content={Object.fromEntries(frameworks.map((framework) => [framework, children]))} />
);
