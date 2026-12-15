import fs from 'node:fs';
import path from 'node:path';
import { FRAMEWORKS, type Framework, frameworkSuffixMap } from '@porsche-design-system/shared';
import { getSkillName, type SkillId } from '../registry';
import { resolveFrameworkPlaceholder } from './links';

export const SKILL_STAGING_DIR = 'packages/storefront/projects/skills/generated';

/** The staged tree of one framework, named by its suffix (`js`, not `vanilla-js`) like the skills in it. */
export const stagedFrameworkDir = (framework: Framework): string =>
  `${SKILL_STAGING_DIR}/${frameworkSuffixMap[framework]}`;

export const stagedSkillDir = (skillId: SkillId, framework: Framework): string =>
  `${stagedFrameworkDir(framework)}/skills/${getSkillName(skillId, framework)}`;

export const stagedSkillDirs = (skillId: SkillId): Record<Framework, string> =>
  Object.fromEntries(FRAMEWORKS.map((fw) => [fw, stagedSkillDir(skillId, fw)])) as Record<Framework, string>;

/**
 * Where a skill built from the Storefront's Markdown is staged until it replaces today's (#4941): outside the trees
 * the wrappers copy, so no package ships it.
 */
export const SKILL_PREVIEW_DIR = `${SKILL_STAGING_DIR}/preview`;

export const previewSkillDir = (skillId: SkillId, framework: Framework): string =>
  `${SKILL_PREVIEW_DIR}/${getSkillName(skillId, framework)}`;

/** What the definition of a previewed skill resolved to, which the tests compare with their snapshot. */
export const previewOutputDescription = (skillId: SkillId, framework: Framework): string =>
  `${SKILL_PREVIEW_DIR}/outputs/${getSkillName(skillId, framework)}.txt`;

/** Built wrapper roots used to validate references to sibling package artifacts. */
export const WRAPPER_DIST_DIRS: Record<Framework, string> = {
  'vanilla-js': 'packages/components-js/dist/components-wrapper',
  angular: 'packages/components-angular/dist/angular-wrapper',
  react: 'packages/components-react/dist/react-wrapper',
  vue: 'packages/components-vue/dist/vue-wrapper',
};

/** Filesystem writer for one framework's generated skill tree. */
export class SkillTree {
  public readonly root: string;
  public readonly framework: Framework;
  private readonly layout: readonly string[];

  constructor(root: string, framework: Framework, layout: readonly string[] = []) {
    this.root = root;
    this.framework = framework;
    this.layout = layout;
  }

  public resolve(...segments: string[]): string {
    return path.join(this.root, ...segments);
  }

  public reset(): void {
    fs.rmSync(this.root, { recursive: true, force: true });
    fs.mkdirSync(this.root, { recursive: true });
    for (const dir of this.layout) {
      fs.mkdirSync(this.resolve(dir), { recursive: true });
    }
  }

  /** Resolves framework placeholders and returns the tree-relative path written. */
  public write(relativePath: string, content: string): string {
    const target = this.resolve(relativePath);
    const resolved = resolveFrameworkPlaceholder(content, this.framework);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, resolved.endsWith('\n') ? resolved : `${resolved}\n`, 'utf-8');
    return relativePath;
  }

  public writeReference(relativePath: string, content: string): string {
    return this.write(path.posix.join('references', relativePath), content);
  }
}
