import { type FrameworkRenderContext, resolveFrameworkValues } from '@porsche-design-system/shared';
import type { ReactProps } from '../../../react';
import { FrameworkContent } from '../FrameworkContent';
import type { FrameworkNameProps, FrameworkSkillProps } from './FrameworkName.contract';

const formatMap = {
  suffix: 'frameworkSuffix',
  name: 'frameworkName',
} as const;

const FrameworkValue = ({ resolve }: { resolve: (context: FrameworkRenderContext) => string }) => (
  <FrameworkContent content={resolveFrameworkValues(resolve)} />
);

/** The framework selected storefront-wide, as plain text. */
export const FrameworkName = ({ format = 'suffix' }: ReactProps<FrameworkNameProps>) => (
  <FrameworkValue resolve={(context) => context[formatMap[format]]} />
);

export const FrameworkPackage = () => <FrameworkValue resolve={(context) => context.componentPackageName} />;

export const FrameworkSkill = ({ skill = 'knowledge' }: ReactProps<FrameworkSkillProps>) => (
  <FrameworkValue resolve={(context) => context.getSkillName(skill)} />
);
