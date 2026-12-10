import {
  type FrameworkRenderContext,
  getFrameworkRenderContext,
  type SkillId,
} from '@porsche-design-system/shared/models';
import { defineMarkdownComponent, type MarkdownComponent } from '../../../renderer/define';

/** A value of the framework being written, as plain text, which joins the text around it. */
const defineFrameworkText = <P>(
  name: string,
  resolve: (context: FrameworkRenderContext, props: P) => string
): MarkdownComponent<P> =>
  defineMarkdownComponent<P>(name, (props, { framework }) => [
    { type: 'text', value: resolve(getFrameworkRenderContext(framework), props) },
  ]);

export type FrameworkNameProps = {
  /** `suffix`, the default, as in package and skill names (`js`, `react`), or the `name` (`Vanilla JS`, `React`). */
  format?: 'suffix' | 'name';
};

/**
 * The framework, as plain text, so it can be used inline anywhere, including inside a code block.
 *
 * In Markdown, the framework being written: `react`, or `React` as its name.
 */
export const FrameworkName = defineFrameworkText<FrameworkNameProps>(
  'FrameworkName',
  ({ frameworkName, frameworkSuffix }, { format = 'suffix' }) => (format === 'name' ? frameworkName : frameworkSuffix)
);

/**
 * The npm package of the framework, e.g. `@porsche-design-system/components-react`.
 *
 * In Markdown, the package of the framework being written.
 */
export const FrameworkPackage = defineFrameworkText<object>(
  'FrameworkPackage',
  ({ componentPackageName }) => componentPackageName
);

export type FrameworkSkillProps = {
  skill?: SkillId;
};

/**
 * The skill directory of the framework, e.g. `pds-knowledge-react`.
 *
 * In Markdown, the skill of the framework being written.
 */
export const FrameworkSkill = defineFrameworkText<FrameworkSkillProps>(
  'FrameworkSkill',
  ({ getSkillName }, { skill = 'knowledge' }) => getSkillName(skill)
);
