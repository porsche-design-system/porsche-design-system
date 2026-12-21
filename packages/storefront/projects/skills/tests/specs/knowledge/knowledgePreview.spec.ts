import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FRAMEWORKS, getSkillName } from '@porsche-design-system/shared';
import { previewOutputDescription, previewSkillDir, WRAPPER_DIST_DIRS } from '@skills/shared/skillTree';
import { listSkillTreeFiles } from '@skills/shared/skillTreeFiles';
import { localPorscheDesignSystemVersion } from '@skills/shared/version';
import { describe, expect, it } from 'vitest';

/**
 * The knowledge skill as `build:knowledgePreview` wrote it from the Storefront's Markdown, next to the skill the
 * wrappers ship (#4941). What each page holds is snapshotted by the Storefront, which writes the same pages next to its
 * HTML (`markdownOutput.spec.ts`); here it is which files a skill has, that they link each other, and its `SKILL.md`.
 */
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../../..');

const SKILL_MD = 'SKILL.md';
const DEPRECATIONS = 'references/deprecations.md';
/** What a skill links in the package it ships in, from its root: `<package>/skills/<skill>/`. */
const PACKAGE_FILES = ['../../CHANGELOG.md'];

const FENCED_CODE = /^(`{3,}|~{3,})[\s\S]*?^\1/gm;
const LINK = /\]\(([^)\s]+)\)/g;
const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i;

/** The targets of the links of a file, but those in its code. */
const linksOf = (markdown: string): string[] =>
  Array.from(markdown.replace(FENCED_CODE, '').matchAll(LINK), ([, target]) => target);

/** The frontmatter of a file, by its fields. */
const frontmatterOf = (markdown: string): Record<string, string> =>
  Object.fromEntries(
    (markdown.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '')
      .split('\n')
      .map((line) => line.match(/^([\w-]+): (.*)$/))
      .flatMap((match) => (match ? [[match[1], match[2]]] : []))
  );

describe.each(FRAMEWORKS)('knowledge skill from the Markdown of the Storefront for %s', (framework) => {
  const name = getSkillName('knowledge', framework);
  const root = path.join(REPO_ROOT, previewSkillDir('knowledge', framework));
  const files = fs.existsSync(root) ? listSkillTreeFiles(root) : [];
  const read = (file: string): string => fs.readFileSync(path.join(root, file), 'utf8');
  /** The pages and examples of the Storefront, which its definition resolved to. */
  const pages = files.filter((file) => file !== SKILL_MD && file !== DEPRECATIONS);
  const skillMd = files.includes(SKILL_MD) ? read(SKILL_MD) : '';

  it('resolves to the files its definition describes', async () => {
    const description = fs.readFileSync(path.join(REPO_ROOT, previewOutputDescription('knowledge', framework)), 'utf8');

    expect(description).toContain(`Written for ${framework}. ${pages.length} files.`);
    await expect(description).toMatchFileSnapshot(`__snapshots__/outputs/${name}.txt`);
  });

  it('holds its `SKILL.md` and nothing but references next to it, one Markdown file each', () => {
    expect(files).toContain(SKILL_MD);
    expect(files).toContain(DEPRECATIONS);
    expect(pages.length).toBeGreaterThan(0);
    expect(pages.filter((file) => !file.startsWith('references/') || !file.endsWith('.md'))).toEqual([]);
  });

  it('links every other file of the skill relatively, where it is', () => {
    const relative = files.flatMap((file) =>
      linksOf(read(file))
        .filter((target) => !HAS_SCHEME.test(target) && !target.startsWith('#'))
        .map((target) => ({ file, target }))
    );
    const broken = relative.filter(({ file, target }) => {
      if (file === SKILL_MD && PACKAGE_FILES.includes(target)) {
        return false;
      }
      return target.startsWith('/') || !fs.existsSync(path.join(root, path.dirname(file), target.replace(/#.*$/, '')));
    });

    expect(relative.length).toBeGreaterThan(0);
    expect(broken.map(({ file, target }) => `${file}: ${target}`)).toEqual([]);
  });

  it('links nothing in the package it ships in that the wrapper does not ship', () => {
    const wrapper = path.join(REPO_ROOT, WRAPPER_DIST_DIRS[framework]);
    const linked = linksOf(skillMd).filter((target) => target.startsWith('../'));

    expect(fs.existsSync(wrapper), `${WRAPPER_DIST_DIRS[framework]} is missing — build the wrappers`).toBe(true);
    expect(linked).toEqual(PACKAGE_FILES);
    // From `<wrapper>/skills/<skill>/`, where the skill ships.
    expect(linked.filter((target) => !fs.existsSync(path.join(wrapper, 'skills', name, target)))).toEqual([]);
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

  it('starts every page with frontmatter for the release it describes', () => {
    const version = `\nversion: ${localPorscheDesignSystemVersion}\n`;

    expect(pages.filter((file) => !read(file).startsWith('---\ntitle: ') || !read(file).includes(version))).toEqual([]);
  });

  describe('SKILL.md', () => {
    it('starts with the frontmatter that activates the skill, named like its folder', () => {
      const { name: skill, description, ...others } = frontmatterOf(skillMd);

      expect(skill).toBe(name);
      expect(path.basename(root)).toBe(name);
      expect(description.length).toBeGreaterThan(0);
      expect(description.length).toBeLessThanOrEqual(1024);
      expect(others).toEqual({});
    });

    it('stays below the 500 lines a `SKILL.md` should have', () => {
      expect(skillMd.split('\n').length).toBeLessThan(500);
    });

    it('holds its instructions, the index of deprecated APIs and the references, in that order', () => {
      const headings = Array.from(skillMd.matchAll(/^##? (.+)$/gm), ([, heading]) => heading);

      expect(headings[0]).toMatch(/^Porsche Design System \(`(js|angular|react|vue)`\)$/);
      expect(headings.slice(-2)).toEqual(['Deprecations', 'References']);
      expect(linksOf(skillMd)).toContain(DEPRECATIONS);
    });

    it('lists every page: linked, or named as a tab next to the first tab of its page, which is linked', () => {
      const listed = new Set<string>();
      for (const line of skillMd.slice(skillMd.indexOf('\n## References\n')).split('\n')) {
        const [first, ...others] = linksOf(line).filter((target) => target.startsWith('references/'));
        if (!line.startsWith('- [') || !first) {
          continue;
        }
        listed.add(first);
        for (const target of others) {
          listed.add(target);
        }
        for (const [, tab] of (line.match(/ Tabs: (.*?)\.(?: Code: |$)/)?.[1] ?? '').matchAll(/`([^`]+)`/g)) {
          listed.add(`${path.posix.dirname(first)}/${tab}.md`);
        }
      }

      expect(pages.filter((file) => !listed.has(file))).toEqual([]);
      expect([...listed].filter((file) => !pages.includes(file))).toEqual([]);
    });
  });

  describe('index of deprecated APIs', () => {
    it('names each reference from the root of the skill and links it from where the index is', () => {
      const references = Array.from(
        read(DEPRECATIONS).matchAll(/\[(references\/[^\]]+)\]\(([^)]+)\)/g),
        ([, reference, target]) => ({ reference, target })
      );

      expect(references.length).toBeGreaterThan(0);
      expect(references.filter(({ reference }) => !pages.includes(reference))).toEqual([]);
      expect(
        references.filter(
          ({ reference, target }) => path.posix.join(path.posix.dirname(DEPRECATIONS), target) !== reference
        )
      ).toEqual([]);
    });
  });
});
