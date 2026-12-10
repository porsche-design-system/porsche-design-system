import type { Code as CodeContract, CodeProps } from '@porsche-design-system/docs-components/content/Code';
import type { ReactComponentOf } from '@/models/docsComponents';

const variantClassMap: Record<NonNullable<CodeProps['variant']>, string> = {
  nowrap: 'whitespace-nowrap',
  value: 'select-none cursor-no-drop',
};

export const Code: ReactComponentOf<typeof CodeContract> = ({ variant, children }) => (
  <code className={variant ? variantClassMap[variant] : undefined}>{children}</code>
);
