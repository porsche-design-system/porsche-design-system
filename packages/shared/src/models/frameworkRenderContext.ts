import {
  FRAMEWORKS,
  type Framework,
  type FrameworkName,
  type FrameworkSuffix,
  frameworkNameMap,
  frameworkSuffixMap,
  getWrapperPackageName,
  type WrapperPackageName,
} from './framework';
import { getSkillName, type SkillId } from './skill';

/** What a value written for every framework is derived from, e.g. the command that installs its package. */
export type FrameworkRenderContext = {
  framework: Framework;
  frameworkName: FrameworkName;
  frameworkSuffix: FrameworkSuffix;
  componentPackageName: WrapperPackageName;
  componentPackageWindowsPath: `@porsche-design-system\\components-${FrameworkSuffix}`;
  getSkillName: <TSkillId extends SkillId>(skill: TSkillId) => `pds-${TSkillId}-${FrameworkSuffix}`;
};

export const getFrameworkRenderContext = (framework: Framework): FrameworkRenderContext => {
  const frameworkSuffix = frameworkSuffixMap[framework];

  return {
    framework,
    frameworkName: frameworkNameMap[framework],
    frameworkSuffix,
    componentPackageName: getWrapperPackageName(framework),
    componentPackageWindowsPath: `@porsche-design-system\\components-${frameworkSuffix}`,
    getSkillName: (skill) => getSkillName(skill, framework),
  };
};

/** A value for every framework, derived from its render context. */
export const resolveFrameworkValues = <T>(resolve: (context: FrameworkRenderContext) => T): Record<Framework, T> =>
  Object.fromEntries(
    FRAMEWORKS.map((framework) => [framework, resolve(getFrameworkRenderContext(framework))])
  ) as Record<Framework, T>;
