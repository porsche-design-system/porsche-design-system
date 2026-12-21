import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The skills project depends on the Storefront, never the other way round, and through one module: `@/outputs`
 * (`packages/storefront/src/outputs/index.ts`), which gives it the definition of the knowledge skill and what writes
 * its files. So what the two share is in one place, and neither reaches into the other.
 */
const SKILLS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const STOREFRONT_DIR = path.resolve(SKILLS_DIR, '../..');
const STOREFRONT_SRC = path.join(STOREFRONT_DIR, 'src');
const ENTRY = '@/outputs';

const SOURCE = /\.(ts|tsx|mts|mjs|cjs|mdx)$/;

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : SOURCE.test(entry.name) ? [file] : [];
  });

/** The modules a file imports, statically or with `import()` or `require()`. */
const specifiersOf = (file: string): string[] =>
  Array.from(
    fs
      .readFileSync(file, 'utf8')
      .matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|^import\s+)['"]([^'"]+)['"]/gm),
    ([, specifier]) => specifier
  );

const importsOf = (dirs: string[]): { file: string; specifier: string }[] =>
  dirs.flatMap(walk).flatMap((file) => specifiersOf(file).map((specifier) => ({ file, specifier })));

describe('the boundary between the skills project and the Storefront', () => {
  it('lets the skills project import one module of the Storefront, its outputs', () => {
    const imports = importsOf([path.join(SKILLS_DIR, 'src'), path.join(SKILLS_DIR, 'scripts')]);
    const intoStorefront = imports.filter(({ file, specifier }) =>
      specifier.startsWith('.')
        ? path.resolve(path.dirname(file), specifier).startsWith(`${STOREFRONT_SRC}${path.sep}`)
        : specifier.startsWith('@/')
    );

    expect(intoStorefront.length).toBeGreaterThan(0);
    expect(
      intoStorefront
        .filter(({ specifier }) => specifier !== ENTRY)
        .map(({ file, specifier }) => `${path.relative(SKILLS_DIR, file)}: ${specifier}`)
    ).toEqual([]);
  });

  it('keeps the Storefront from importing the skills project', () => {
    const imports = importsOf([STOREFRONT_SRC, path.join(STOREFRONT_DIR, 'scripts')]);
    const intoSkills = imports.filter(
      ({ file, specifier }) =>
        specifier.startsWith('@porsche-design-system/skills') ||
        (specifier.startsWith('.') &&
          path.resolve(path.dirname(file), specifier).startsWith(`${SKILLS_DIR}${path.sep}`))
    );

    expect(imports.length).toBeGreaterThan(0);
    expect(intoSkills.map(({ file, specifier }) => `${path.relative(STOREFRONT_DIR, file)}: ${specifier}`)).toEqual([]);
  });
});
