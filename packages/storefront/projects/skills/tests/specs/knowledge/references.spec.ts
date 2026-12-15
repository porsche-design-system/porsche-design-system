import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FRAMEWORKS, getSkillName } from '@porsche-design-system/shared';
import { previewOutputDescription, previewSkillDir } from '@skills/shared/skillTree';
import { listSkillTreeFiles } from '@skills/shared/skillTreeFiles';
import { localPorscheDesignSystemVersion } from '@skills/shared/version';
import { describe, expect, it } from 'vitest';

/**
 * The references of the knowledge skill as `build:knowledgePreview` wrote them from the Storefront's Markdown, next to
 * the skill the wrappers ship (#4941). What each file holds is snapshotted by the Storefront, which writes the same
 * pages next to its HTML (`markdownOutput.spec.ts`); here it is which files a skill has, and that they link each other.
 */
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../../..');

const FENCED_CODE = /^(`{3,}|~{3,})[\s\S]*?^\1/gm;
const LINK = /\]\(([^)\s]+)\)/g;
const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i;

/** The targets of the links of a file, but those in its code. */
const linksOf = (markdown: string): string[] =>
  Array.from(markdown.replace(FENCED_CODE, '').matchAll(LINK), ([, target]) => target);

describe.each(FRAMEWORKS)('knowledge skill references for %s', (framework) => {
  const name = getSkillName('knowledge', framework);
  const root = path.join(REPO_ROOT, previewSkillDir('knowledge', framework));
  const files = fs.existsSync(root) ? listSkillTreeFiles(root) : [];
  const read = (file: string): string => fs.readFileSync(path.join(root, file), 'utf8');

  it('resolves to the files its definition describes', async () => {
    const description = fs.readFileSync(path.join(REPO_ROOT, previewOutputDescription('knowledge', framework)), 'utf8');

    expect(description).toContain(`Written for ${framework}. ${files.length} files.`);
    await expect(description).toMatchFileSnapshot(`__snapshots__/outputs/${name}.txt`);
  });

  it('holds nothing but references, one Markdown file each', () => {
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((file) => !file.startsWith('references/') || !file.endsWith('.md'))).toEqual([]);
  });

  it('links every other file of the skill relatively, where it is', () => {
    const relative = files.flatMap((file) =>
      linksOf(read(file))
        .filter((target) => !HAS_SCHEME.test(target) && !target.startsWith('#'))
        .map((target) => ({ file, target }))
    );
    const broken = relative.filter(
      ({ file, target }) =>
        target.startsWith('/') || !fs.existsSync(path.join(root, path.dirname(file), target.replace(/#.*$/, '')))
    );

    expect(relative.length).toBeGreaterThan(0);
    expect(broken.map(({ file, target }) => `${file}: ${target}`)).toEqual([]);
  });

  it('links what it has no file for on the Storefront of the release it describes', () => {
    const storefront = `https://designsystem.porsche.com/v${localPorscheDesignSystemVersion}/`;
    const elsewhere = files.flatMap((file) =>
      linksOf(read(file)).filter((target) => target.startsWith('https://designsystem.porsche.com/'))
    );

    expect(elsewhere.length).toBeGreaterThan(0);
    expect(elsewhere.filter((target) => !target.startsWith(storefront))).toEqual([]);
  });

  it('names the wrapper of its framework where a page names those of all frameworks', () => {
    expect(files.filter((file) => read(file).includes('{js|angular|react|vue}'))).toEqual([]);
  });

  it('starts every file with frontmatter for the release it describes', () => {
    const version = `\nversion: ${localPorscheDesignSystemVersion}\n`;

    expect(files.filter((file) => !read(file).startsWith('---\ntitle: ') || !read(file).includes(version))).toEqual([]);
  });
});
