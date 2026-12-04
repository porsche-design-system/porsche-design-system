import type { SkillId } from '@porsche-design-system/shared/models';
import { declareMarkdownComponent } from '../../../renderer/define';

export type FrameworkNameProps = {
  /** `suffix`, the default, as in package and skill names (`js`, `react`), or the `name` (`Vanilla JS`, `React`). */
  format?: 'suffix' | 'name';
};

/** The framework, as plain text, so it can be used inline anywhere, including inside a code block. */
export const FrameworkName = declareMarkdownComponent<FrameworkNameProps>('FrameworkName');

/** The npm package of the framework, e.g. `@porsche-design-system/components-react`. */
export const FrameworkPackage = declareMarkdownComponent<object>('FrameworkPackage');

export type FrameworkSkillProps = {
  skill?: SkillId;
};

/** The skill directory of the framework, e.g. `pds-knowledge-react`. */
export const FrameworkSkill = declareMarkdownComponent<FrameworkSkillProps>('FrameworkSkill');
