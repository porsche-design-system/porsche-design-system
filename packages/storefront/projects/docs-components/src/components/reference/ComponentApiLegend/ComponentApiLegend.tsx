import { FlagsLegend } from '@/utils/getFlags';
import type { ReactProps } from '../../../react';
import { getApiFlags } from '../ComponentApi/apiFlags';
import type { ComponentApiLegendProps } from './ComponentApiLegend.contract';

/** Explains the flags these APIs show. */
export const ComponentApiLegend = ({ apis }: ReactProps<ComponentApiLegendProps>) => (
  <FlagsLegend flags={getApiFlags(apis)} className="my-fluid-lg" />
);
