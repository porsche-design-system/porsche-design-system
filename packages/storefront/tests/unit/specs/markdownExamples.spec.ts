import type { Page } from '@porsche-design-system/docs-components/markdown';
import { describe, expect, it } from 'vitest';
import { getExampleCodeFiles } from '@/utils/markdownExamples';

const link = (url: string) => ({ type: 'link' as const, url, children: [{ type: 'text' as const, value: url }] });

/** A page as `Example` renders it: with a link to the code of each pattern or template it shows. */
const page = (route: string, title: string, codePaths: string[]): Page => ({
  route,
  file: `${route}/page.mdx`,
  metadata: {},
  kind: 'independent',
  frameworks: ['vanilla-js', 'angular', 'react', 'vue'],
  trees: {
    react: {
      type: 'root',
      children: [{ type: 'paragraph', children: codePaths.map(link) }],
    },
  },
  place: {
    category: { route: 'templates', title: 'Templates' },
    sitemapPage: { route, title },
  },
});

const LANDING_PAGE = page('templates/landing-page', 'Landing Page', ['/examples/templates/landing-page.md']);

const codeOf = ({ trees }: Page): string[] =>
  (trees.react?.children ?? []).flatMap((node) => (node.type === 'code' ? [node.value] : []));

describe('getExampleCodeFiles', () => {
  it('writes the code of an example a page links next to its built page, placed like that page', () => {
    const [{ page: code, example }, ...rest] = getExampleCodeFiles([LANDING_PAGE], '');

    expect(rest).toEqual([]);
    expect(example.id).toBe('templates/landing-page');
    expect(code).toMatchObject({
      route: 'examples/templates/landing-page',
      file: '@porsche-design-system/examples/templates/landing-page',
      kind: 'independent',
      metadata: { title: example.title, description: example.description },
      place: LANDING_PAGE.place,
    });
    expect(JSON.stringify(code.trees.react)).toContain('{"type":"link","url":"/templates/landing-page"');
  });

  it('writes no code for an example no page links', () => {
    expect(getExampleCodeFiles([], '')).toEqual([]);
    expect(getExampleCodeFiles([page('templates/landing-page', 'Landing Page', ['/examples/x.md'])], '')).toEqual([]);
  });

  it('names the media of the code by their URLs in this deployment', () => {
    const [{ page: code }] = getExampleCodeFiles([LANDING_PAGE], 'v4');
    const [markup] = codeOf(code);

    expect(markup).toContain('"https://designsystem.porsche.com/v4/examples/media/');
    expect(markup.replaceAll('https://designsystem.porsche.com/v4/examples/media/', '')).not.toContain(
      '/examples/media/'
    );
  });
});
