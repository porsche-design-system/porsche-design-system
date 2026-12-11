import { PFlag } from '@porsche-design-system/components-react/ssr';
import type { ReactProps } from '../../../react';
import type { FlagProps } from './Flag.contract';

export const Flag = ({ name }: ReactProps<FlagProps>) => <PFlag className="me-static-sm" name={name} size="inherit" />;
