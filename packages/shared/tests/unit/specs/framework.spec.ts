import { describe, expect, it } from 'vitest';
import {
  FRAMEWORKS,
  frameworkNameMap,
  frameworkSuffixMap,
  getWrapperPackageName,
  isFramework,
} from '../../../src/models/framework';
import { getFrameworkRenderContext, resolveFrameworkValues } from '../../../src/models/frameworkRenderContext';
import { getSkillName, SKILL_IDS } from '../../../src/models/skill';

describe('isFramework()', () => {
  it.each(FRAMEWORKS)('should accept %s', (framework) => {
    expect(isFramework(framework)).toBe(true);
  });

  it.each(['js', 'next', 'svelte', '', undefined])('should reject %s', (value) => {
    expect(isFramework(value)).toBe(false);
  });
});

describe('framework vocabulary', () => {
  it('should name, suffix and package every framework', () => {
    expect(
      FRAMEWORKS.map((framework) => [
        framework,
        frameworkNameMap[framework],
        frameworkSuffixMap[framework],
        getWrapperPackageName(framework),
      ])
    ).toEqual([
      ['vanilla-js', 'Vanilla JS', 'js', '@porsche-design-system/components-js'],
      ['angular', 'Angular', 'angular', '@porsche-design-system/components-angular'],
      ['react', 'React', 'react', '@porsche-design-system/components-react'],
      ['vue', 'Vue', 'vue', '@porsche-design-system/components-vue'],
    ]);
  });
});

describe('getFrameworkRenderContext()', () => {
  it('should resolve the Vanilla JS package and skill suffix to js', () => {
    const context = getFrameworkRenderContext('vanilla-js');

    expect(context).toMatchObject({
      framework: 'vanilla-js',
      frameworkName: 'Vanilla JS',
      frameworkSuffix: 'js',
      componentPackageName: '@porsche-design-system/components-js',
      componentPackageWindowsPath: '@porsche-design-system\\components-js',
    });
    expect(context.getSkillName('knowledge')).toBe('pds-knowledge-js');
  });
});

describe('resolveFrameworkValues()', () => {
  it('should resolve a value for every framework', () => {
    expect(resolveFrameworkValues(({ componentPackageName }) => componentPackageName)).toEqual({
      'vanilla-js': '@porsche-design-system/components-js',
      angular: '@porsche-design-system/components-angular',
      react: '@porsche-design-system/components-react',
      vue: '@porsche-design-system/components-vue',
    });
  });
});

describe('getSkillName()', () => {
  it('should name a skill after its id and the framework suffix', () => {
    expect(SKILL_IDS.map((skill) => getSkillName(skill, 'react'))).toEqual([
      'pds-knowledge-react',
      'pds-audit-deprecations-react',
    ]);
  });
});
