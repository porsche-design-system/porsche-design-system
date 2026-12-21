import { componentMeta } from '@porsche-design-system/component-meta';
import type { Output } from '@porsche-design-system/docs-components/markdown';
import { collectDeprecations } from '@skills/knowledge/deprecations/collect';
import { assertOutputReferences } from '@skills/knowledge/deprecations/outputReferences';
import { renderDeprecationsReference } from '@skills/knowledge/deprecations/reference';
import type { DeprecationEntry, DeprecationSource } from '@skills/knowledge/deprecations/types';
import { describe, expect, it } from 'vitest';

/**
 * The references of the index of deprecated APIs: the file the skill has for the page that documents a replacement.
 * That each exists in the skill as it is built is checked there (`knowledgeSkill.spec.ts`).
 */

const output = (paths: string[]): Pick<Output, 'files' | 'definition'> => ({
  files: paths.map((path) => ({ path })) as unknown as Output['files'],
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
    reference: 'references/scss/introduction.md',
    ...entry,
  })),
});

const referenceOf = (id: string): string | undefined =>
  collectDeprecations()
    .flatMap(({ entries }) => entries)
    .find((entry) => entry.id === id)?.reference;

describe('the references of the collected deprecations', () => {
  it('name the API page of a component, by the tag that owns what is deprecated or is deprecated itself', () => {
    expect(referenceOf('prop/p-accordion/heading')).toBe('references/components/accordion/api.md');
    expect(referenceOf('component/p-display')).toBe('references/components/display/api.md');
  });

  it('name the API page of the component that documents a tag: itself, or the one it is only valid in', () => {
    const references = new Set(
      collectDeprecations()
        .find(({ category }) => category === 'components')
        ?.entries.map(({ reference }) => reference)
    );
    const pages = Object.entries(componentMeta)
      .filter(([, meta]) => meta.isChunked && !meta.requiredParent)
      .map(([tag]) => `references/components/${tag.replace(/^p-/, '')}/api.md`);

    expect(references.size).toBeGreaterThan(0);
    expect([...references].filter((reference) => !reference || !pages.includes(reference))).toEqual([]);
  });

  it('name the introduction of a styling package', () => {
    const scss = collectDeprecations().find(({ category }) => category === 'scss');

    expect(scss?.entries.length).toBeGreaterThan(0);
    expect(new Set(scss?.entries.map(({ reference }) => reference))).toEqual(
      new Set(['references/scss/introduction.md'])
    );
  });
});

describe('assertOutputReferences', () => {
  it('passes for references the output has a file for, and for an entry without one', () => {
    const sources = [source('scss', [{}, { reference: undefined }])];

    expect(() => assertOutputReferences(sources, output(['references/scss/introduction.md']))).not.toThrow();
  });

  it('fails for a reference the output has no file for', () => {
    const sources = [
      source('components', [
        { id: 'prop/p-accordion/heading', reference: 'references/components/accordion/api.md' },
        { id: 'prop/p-button/type', reference: 'references/components/button/api.md' },
      ]),
    ];

    expect(() => assertOutputReferences(sources, output(['references/components/button/api.md']))).toThrow(
      'Output "pds-knowledge-react": the index of deprecated APIs names files it does not have:\n' +
        '- references/components/accordion/api.md for prop/p-accordion/heading'
    );
  });
});

describe('renderDeprecationsReference', () => {
  const sources = [source('scss', [{ id: 'scssVariable/x' }])];

  it('links a reference as the skill links its files, and names it from the root of the skill', () => {
    expect(
      renderDeprecationsReference(sources, 'react', (reference) => reference.replace('references/', ''))
    ).toContain('[references/scss/introduction.md](scss/introduction.md)');
  });
});
