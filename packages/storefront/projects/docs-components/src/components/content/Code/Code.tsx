import type { ReactProps } from '../../../react';
import type { CodeProps } from './Code.contract';

const variantClassMap: Record<NonNullable<CodeProps['variant']>, string> = {
  nowrap: 'whitespace-nowrap',
  value: 'select-none cursor-no-drop',
};

export const Code = ({ variant, children }: ReactProps<CodeProps>) => (
  <code className={variant ? variantClassMap[variant] : undefined}>{children}</code>
);
