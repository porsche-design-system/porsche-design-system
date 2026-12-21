import type { Output, Page } from '@porsche-design-system/docs-components/markdown';
import { collectDeprecations } from '@skills/knowledge/deprecations/collect';
import { withOutputReferences } from '@skills/knowledge/deprecations/outputReferences';
import { renderDeprecationsReference } from '@skills/knowledge/deprecations/reference';
import type { DeprecationEntry, DeprecationSource } from '@skills/knowledge/deprecations/types';
import { describe, expect, it } from 'vitest';

/**
 * The references of the index of deprecated APIs in a skill built from the Storefront's Markdown: the file of the page
 * that documents a replacement, as the output of the skill places it.
 */

const page = (route: string): Page => ({
  route,
  file: `${route}/page.mdx`,
  metadata: {},
  frameworks: ['react'],
  differs: false,
  trees: {},
  documents: [],
  place: { category: { route: '', title: '' }, sitemapPage: { route, title: route } },
});

const output = (routes: string[]): Pick<Output, 'pages' | 'pathOf' | 'definition'> => ({
  pages: routes.map(page),
  pathOf: ({ route }) => `references/${route}.md`,
  definition: { name: 'pds-knowledge-react' } as Output['definition'],
});

const source = (category: DeprecationSource['category'], entries: Partial<DeprecationEntry>[]): DeprecationSource => ({
  category,
  origin: () => category,
  entries: entries.map((entry) => ({
    id: 'id',
    usageKind: 'prop',
    source: category,
    identifier: 'identifier',
    reference: 'references/before.md',
    ...entry,
  })),
});

const referencesOf = (sources: DeprecationSource[]): (string | undefined)[] =>
  sources.flatMap(({ entries }) => entries.map(({ reference }) => reference));

describe('withOutputReferences', () => {
  it('names the API page of a component, by the tag that owns what is deprecated or is deprecated itself', () => {
    const sources = [
      source('components', [
        { usageKind: 'prop', owner: 'p-accordion', identifier: 'heading' },
        { usageKind: 'component', identifier: 'p-display' },
      ]),
    ];

    expect(
      referencesOf(withOutputReferences(sources, output(['components/accordion/api', 'components/display/api'])))
    ).toEqual(['references/components/accordion/api.md', 'references/components/display/api.md']);
  });

  it('names the API page of its parent for a component that is only valid in another', () => {
    const sources = [source('components', [{ owner: 'p-select-option', identifier: 'value' }])];

    expect(referencesOf(withOutputReferences(sources, output(['components/select/api'])))).toEqual([
      'references/components/select/api.md',
    ]);
  });

  it('names the introduction of a styling package, and leaves an entry without a reference as it is', () => {
    const sources = [
      source('scss', [{ identifier: '$pds-border-radius-small' }]),
      source('vanillaExtract', [{ identifier: 'borderRadiusSmall', reference: undefined }]),
    ];

    expect(
      referencesOf(withOutputReferences(sources, output(['scss/introduction', 'vanilla-extract/introduction'])))
    ).toEqual(['references/scss/introduction.md', undefined]);
  });

  it('fails for a reference the output has no file for', () => {
    const sources = [source('components', [{ id: 'prop/p-accordion/heading', owner: 'p-accordion' }])];

    expect(() => withOutputReferences(sources, output(['components/button/api']))).toThrow(
      'Output "pds-knowledge-react": the index of deprecated APIs names components/accordion/api for ' +
        'prop/p-accordion/heading, which it has no file for.'
    );
  });

  it('has a page for every deprecated API of this release', () => {
    const routes = [
      ...new Set(
        collectDeprecations().flatMap(({ entries }) =>
          entries.map(({ source: category, owner, identifier }) =>
            category === 'components' ? `components/${(owner ?? identifier).replace(/^p-/, '')}/api` : undefined
          )
        )
      ),
    ].filter((route): route is string => route !== undefined);
    const styling = ['scss', 'emotion', 'vanilla-extract', 'tailwindcss', 'tokens', 'stylesheets'].map(
      (name) => `${name}/introduction`
    );
    const resolved = withOutputReferences(
      collectDeprecations(),
      output([...routes, ...styling, 'components/icon/api'])
    );

    expect(routes.length).toBeGreaterThan(0);
    expect(referencesOf(resolved).filter((reference) => reference?.startsWith('references/') === false)).toEqual([]);
  });
});

describe('renderDeprecationsReference', () => {
  const sources = [source('scss', [{ id: 'scssVariable/x', reference: 'references/scss/introduction.md' }])];

  it('links a reference as it is named, from the root of the skill, by default', () => {
    expect(renderDeprecationsReference(sources, 'react')).toContain(
      '[references/scss/introduction.md](references/scss/introduction.md)'
    );
  });

  it('links a reference as the skill links its files, and still names it from the root of the skill', () => {
    expect(
      renderDeprecationsReference(sources, 'react', (reference) => reference.replace('references/', ''))
    ).toContain('[references/scss/introduction.md](scss/introduction.md)');
  });
});
