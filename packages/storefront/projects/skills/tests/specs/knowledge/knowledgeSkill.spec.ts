import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentMeta } from '@porsche-design-system/component-meta';
import { FRAMEWORKS, frameworkSuffixMap, getSkillName } from '@porsche-design-system/shared';
import { stagedSkillDescription, stagedSkillDir, WRAPPER_DIST_DIRS } from '@skills/shared/skillTree';
import { listSkillTreeFiles } from '@skills/shared/skillTreeFiles';
import { localPorscheDesignSystemVersion } from '@skills/shared/version';
import { describe, expect, it } from 'vitest';

/**
 * The knowledge skill as `build:skills` wrote it from the Storefront's Markdown. What each page holds is snapshotted
 * by the Storefront, which writes the same pages next to its HTML (`markdownOutput.spec.ts`); here it is which files a
 * skill has, that they link each other, and its `SKILL.md`.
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
  const root = path.join(REPO_ROOT, stagedSkillDir('knowledge', framework));
  const files = fs.existsSync(root) ? listSkillTreeFiles(root) : [];
  const read = (file: string): string => fs.readFileSync(path.join(root, file), 'utf8');
  /** The pages and examples of the Storefront, which its definition resolved to. */
  const pages = files.filter((file) => file !== SKILL_MD && file !== DEPRECATIONS);
  const skillMd = files.includes(SKILL_MD) ? read(SKILL_MD) : '';

  it('resolves to the files its definition describes', async () => {
    const description = fs.readFileSync(path.join(REPO_ROOT, stagedSkillDescription('knowledge', framework)), 'utf8');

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

  it('names the wrapper of its framework where a page names those of several frameworks, itself included', () => {
    // However the placeholder is written: with a part of the frameworks, in another order, or with escaped pipes.
    const placeholders = (file: string): string[] =>
      Array.from(read(file).matchAll(/components-\{([^}\n]*)\}/g), ([, names]) => names.replaceAll('\\', ''));
    const suffix = frameworkSuffixMap[framework];
    const unresolved = files.flatMap((file) =>
      placeholders(file)
        .filter((names) => names.split('|').some((name) => name.trim() === suffix))
        .map((names) => `${file}: {${names}}`)
    );

    expect(unresolved).toEqual([]);
  });

  it('starts every page with frontmatter for the release it describes', () => {
    const version = `\nversion: ${localPorscheDesignSystemVersion}\n`;

    expect(pages.filter((file) => !read(file).startsWith('---\ntitle: ') || !read(file).includes(version))).toEqual([]);
  });

  describe('SKILL.md', () => {
    it('starts with the frontmatter that activates the skill, named like its folder', () => {
      const { name: skill, description, ...others } = frontmatterOf(skillMd);

      expect(skill).toBe(name);
      expect(description.length).toBeGreaterThan(0);
      expect(description.length).toBeLessThanOrEqual(1024);
      expect(others).toEqual({});
    });

    it('names the release it describes where it leads out of the skill', () => {
      const version = localPorscheDesignSystemVersion;

      expect(skillMd).toContain(`This skill was generated for \`${version}\``);
      expect(skillMd).toContain(
        `[exact-version Porsche Design System Storefront](https://designsystem.porsche.com/v${version}/)`
      );
      expect(skillMd).toContain(
        `[exact-version component source](https://github.com/porsche-design-system/porsche-design-system/tree/v${version}/packages/components/src/components)`
      );
      expect(skillMd).toContain('read `../../CHANGELOG.md`');
    });

    it('tells to convert the patterns and templates, which are vanilla HTML and JavaScript, but for js', () => {
      const converts = /\*\*Convert to (Angular|React|Vue) before use\.\*\*/.test(skillMd);

      expect(converts).toBe(framework !== 'vanilla-js');
      expect(skillMd.includes('**Vanilla HTML and JavaScript.**')).toBe(framework === 'vanilla-js');
    });

    it('holds the guidance on server-side rendering for React only', () => {
      expect(skillMd.includes('\n## Server-side rendering (SSR)\n')).toBe(framework === 'react');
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

  describe('components', () => {
    type Tag = keyof typeof componentMeta;
    const tags = Object.keys(componentMeta) as Tag[];
    const nameOf = (tag: string): string => tag.replace(/^p-/, '');
    const statusOf = (tag: Tag): string | undefined =>
      componentMeta[tag].isDeprecated ? 'deprecated' : componentMeta[tag].isExperimental ? 'experimental' : undefined;
    /** The components with a page of their own on the Storefront, as its sitemap selects them. */
    const documented = tags.filter((tag) => componentMeta[tag].isChunked && !componentMeta[tag].requiredParent);
    /** Those that are only valid in another, which the API page of that one documents. */
    const children = tags.filter((tag) => componentMeta[tag].requiredParent);
    const tabOf = (tag: string, tab: string): string => `references/components/${nameOf(tag)}/${tab}.md`;

    it('holds the pages of every component the Storefront documents, and of no other', () => {
      const folders = new Set(
        pages.filter((file) => /^references\/components\/[^/]+\//.test(file)).map((file) => file.split('/')[2])
      );

      expect(documented.length).toBeGreaterThan(0);
      expect([...folders].sort()).toEqual(documented.map(nameOf).sort());
      expect(documented.filter((tag) => !pages.includes(tabOf(tag, 'api')))).toEqual([]);
      expect(documented.filter((tag) => !pages.includes(tabOf(tag, 'accessibility')))).toEqual([]);
    });

    it('documents a component that is only valid in another on the API page of the component it belongs to', () => {
      /**
       * `p-table-cell` is only valid in `p-table-row`, which is only valid in `p-table`, whose page documents both;
       * `p-drilldown-item` is valid in `p-drilldown` and in itself.
       */
      const ownersOf = (tag: Tag, seen = new Set<Tag>([tag])): Tag[] =>
        ([componentMeta[tag].requiredParent ?? []].flat() as Tag[])
          .filter((parent) => !seen.has(parent))
          .flatMap((parent) => (componentMeta[parent].requiredParent ? ownersOf(parent, seen.add(parent)) : [parent]));
      const undocumented = children.filter(
        (tag) =>
          !ownersOf(tag).some(
            (owner) => pages.includes(tabOf(owner, 'api')) && read(tabOf(owner, 'api')).includes(`](#${nameOf(tag)})`)
          )
      );

      expect(children.length).toBeGreaterThan(0);
      expect(undocumented).toEqual([]);
    });

    it('marks a deprecated or experimental component where it is listed and on its pages', () => {
      const flagged = documented.filter(statusOf);
      const listed = (tag: Tag): boolean =>
        skillMd.includes(`](${tabOf(tag, 'configurator')}) (${statusOf(tag)}): `) &&
        /^# .+ \((deprecated|experimental)\)$/m.test(read(tabOf(tag, 'api')));

      expect(flagged.length).toBeGreaterThan(0);
      expect(flagged.filter((tag) => !listed(tag))).toEqual([]);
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
