import type { SkillId } from '@porsche-design-system/shared/models';

export type FrameworkNameProps = {
  /** `suffix`, the default, as in package and skill names (`js`, `react`), or the `name` (`Vanilla JS`, `React`). */
  format?: 'suffix' | 'name';
};

export type FrameworkSkillProps = {
  skill?: SkillId;
};
