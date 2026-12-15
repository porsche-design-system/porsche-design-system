import fs from 'node:fs';
import path from 'node:path';
import {
  matchesRoute,
  outputPaths,
  type Page,
  type PageDocument,
} from '@porsche-design-system/docs-components/markdown';
import { describe, expect, it } from 'vitest';
import { getReleaseStorefrontUrl, knowledgeSkillOutput } from '@/outputs/knowledgeSkill';
import { markdownOutput } from '@/outputs/markdown';
import { getExamplePages, getSitemapSources } from '@/outputs/sitemapSources';

/**
 * The definition of the knowledge skill (`src/outputs/knowledgeSkill.ts`), without building it: what it takes from the
 * Storefront's Markdown, where it writes a page and an example, and how its files link. What it resolves to with the
 * pages rendered is the snapshot of the skills project (`tests/specs/knowledge/references.spec.ts`).
 */

const storefront = 'https://designsystem.porsche.com/v4.12.0';
const definition = knowledgeSkillOutput('react', '4.12.0');
const output = outputPaths(definition);

const USAGE: Page = {
  route: 'components/button/usage',
  file: 'components/button/usage/page.mdx',
  metadata: {},
  frameworks: ['react'],
  differs: false,
  trees: {},
  documents: [],
  place: {
    category: { route: 'components', title: 'Components' },
    sitemapPage: { route: 'components/button', title: 'Button' },
  },
};
const OVERLAY: PageDocument = {
  kind: 'pattern',
  id: 'patterns/header/overlay',
  title: 'Header: Overlay',
  url: '/examples/patterns/header/overlay/index.html',
  tree: { type: 'root', children: [] },
};

describe('getReleaseStorefrontUrl', () => {
  it('names the Storefront of a release, a prerelease included', () => {
    expect(getReleaseStorefrontUrl('4.12.0')).toBe(storefront);
    expect(getReleaseStorefrontUrl('4.12.0-rc.1')).toBe('https://designsystem.porsche.com/v4.12.0-rc.1');
  });
});

describe('knowledgeSkillOutput', () => {
  it('is named like the skill and written for its framework alone', () => {
    expect(definition.name).toBe('pds-knowledge-react');
    expect(definition.frameworks).toEqual(['react']);
    expect(knowledgeSkillOutput('vanilla-js', '4.12.0').name).toBe('pds-knowledge-js');
  });

  it('leaves out what the Markdown of the Storefront does, and adds no page', () => {
    const web = markdownOutput(storefront);
    const routes = getSitemapSources().pages.map(({ route }) => route);
    const excluded = (patterns: typeof web.exclude): string[] =>
      routes.filter((route) => patterns.some((pattern) => matchesRoute(pattern, route)));

    expect(excluded(definition.exclude)).toEqual(excluded(web.exclude));
    expect(definition).not.toHaveProperty('extra');
  });

  it('links the changelog of the package it ships in, where the Markdown of the Storefront links the one on GitHub', () => {
    expect(Object.keys(definition.linked)).toEqual(Object.keys(markdownOutput(storefront).linked));
    expect(definition.linked['news/changelog'].url).toBe('../../CHANGELOG.md');
  });

  it('names `SKILL.md` as its index, which starts with the instructions it is given', () => {
    expect(definition.index).toEqual({ path: 'SKILL.md', introduction: undefined });
    expect(knowledgeSkillOutput('react', '4.12.0', '/skills/SKILL.mdx').index).toEqual({
      path: 'SKILL.md',
      introduction: '/skills/SKILL.mdx',
    });
  });

  it('places every page and every example below `references`, one file per page', () => {
    expect(output.pathOf(USAGE)).toBe('references/components/button/usage.md');
    expect(output.pathOf(USAGE, 'react')).toBe('references/components/button/usage.md');
    expect(output.examplePathOf(OVERLAY)).toBe('references/examples/patterns/header/overlay.md');
    expect(output.examplePathOf({ ...OVERLAY, kind: 'template', id: 'templates/landing-page' })).toBe(
      'references/examples/templates/landing-page.md'
    );
  });

  it('links another file of the skill relative to the file that holds the link', () => {
    const { file } = definition.links;

    expect(file('references/components/button/api.md', 'references/components/button/usage.md')).toBe('api.md');
    expect(file('references/components/select/api.md', 'references/components/button/usage.md')).toBe(
      '../select/api.md'
    );
    expect(file('references/examples/patterns/header/overlay.md', 'references/patterns/header.md')).toBe(
      '../examples/patterns/header/overlay.md'
    );
    expect(file('references/components/button/api.md', 'SKILL.md')).toBe('references/components/button/api.md');
  });

  it('links a page without a file and a file of the Storefront on the Storefront of the release', () => {
    expect(definition.links.page('developing/vue/getting-started')).toBe(
      `${storefront}/developing/vue/getting-started/`
    );
    expect(definition.links.asset('assets/pds-architecture.png')).toBe(`${storefront}/assets/pds-architecture.png`);
  });
});

describe('getExamplePages', () => {
  it('names the built page of every pattern and template the Storefront serves', () => {
    const publicDir = path.resolve(import.meta.dirname, '../../../public');
    const pages = getExamplePages();

    expect(pages).toContain('examples/patterns/header/overlay/index.html');
    expect(pages.filter((page) => !fs.existsSync(path.join(publicDir, page)))).toEqual([]);
  });
});
