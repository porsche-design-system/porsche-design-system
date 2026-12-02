import type {
  FrameworkName as FrameworkNameContract,
  FrameworkPackage as FrameworkPackageContract,
  FrameworkSkill as FrameworkSkillContract,
} from '@porsche-design-system/docs-components/framework/FrameworkName';
import { type FrameworkRenderContext, resolveFrameworkValues } from '@porsche-design-system/shared';
import type { ReactComponentOf } from '@/models/docsComponents';
import { FrameworkContent } from '../FrameworkContent';

const formatMap = {
  suffix: 'frameworkSuffix',
  name: 'frameworkName',
} as const;

const FrameworkValue = ({ resolve }: { resolve: (context: FrameworkRenderContext) => string }) => (
  <FrameworkContent content={resolveFrameworkValues(resolve)} />
);

/** The framework selected storefront-wide, as plain text. */
export const FrameworkName: ReactComponentOf<typeof FrameworkNameContract> = ({ format = 'suffix' }) => (
  <FrameworkValue resolve={(context) => context[formatMap[format]]} />
);

export const FrameworkPackage: ReactComponentOf<typeof FrameworkPackageContract> = () => (
  <FrameworkValue resolve={(context) => context.componentPackageName} />
);

export const FrameworkSkill: ReactComponentOf<typeof FrameworkSkillContract> = ({ skill = 'knowledge' }) => (
  <FrameworkValue resolve={(context) => context.getSkillName(skill)} />
);
