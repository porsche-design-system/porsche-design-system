import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getComponentPaths } from '@porsche-design-system/docs-components/aliases';
import { describe, expect, it } from 'vitest';
import { getImportSources, getMdxFiles, toRelativePath } from '../helpers/mdxDocs';

const mdxComponentsDir = path.resolve(import.meta.dirname, '../../../src/components/mdx');
const docsComponentsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.resolve('@porsche-design-system/docs-components/aliases'))),
  'components'
);
/** What Markdown syntax renders to, through `mdx-components.tsx`; MDX doesn't import it. */
const ELEMENTS = 'elements';

/**
 * The Storefront modules the MDX components may depend on. The registry (#4142) has to take each one along or replace
 * it, so a new dependency is a deliberate choice; an entry ending in `/` allows a folder.
 */
const STOREFRONT_DEPENDENCIES = [
  '@/components/common/DocsImage',
  '@/components/common/DocsLink',
  '@/components/common/ThemeSelect',
  '@/hooks/useResizeHandle',
  '@/hooks/useStorefrontColorScheme',
  '@/hooks/useStorefrontFramework',
  '@/lib/stackblitz/createStackblitzMarkupFromSample',
  '@/links',
  '@/models/docsComponents',
  '@/models/framework',
  '@/utils/examples',
  '@/utils/exampleColorScheme',
  '@/utils/exampleMediaOrigin',
  '@/utils/getBasePath',
  '@/utils/getFlags',
  '@/utils/porscheDesignSystemVersion',
  '@/utils/splitVanillaJsCode',
];

const readDir = (...segments: string[]) =>
  fs.readdirSync(path.join(mdxComponentsDir, ...segments), { withFileTypes: true });

const topics = readDir()
  .filter((entry) => entry.isDirectory() && entry.name !== ELEMENTS)
  .map(({ name }) => name)
  .sort();

/** `content/Notification`, … */
const componentFolders = topics
  .flatMap((topic) =>
    readDir(topic)
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => `${topic}/${name}`)
  )
  .sort();

/** The modules next to the component folders of a topic, or in `elements/`: `framework/FrameworkContent.tsx`, … */
const getHelpers = (folder: string) =>
  readDir(folder)
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map(({ name }) => `${folder}/${name}`);

const helpers = [ELEMENTS, ...topics].flatMap(getHelpers).sort();

/** The first column of the tables of each `### topic/` section of the README: `Notification`, `FrameworkContent.tsx`. */
const getInventory = () => {
  const readme = fs.readFileSync(path.join(mdxComponentsDir, 'README.md'), 'utf8');
  return readme
    .split(/^### /m)
    .slice(1)
    .flatMap((section) => {
      const folder = /^`(\w+)\/`/.exec(section)?.[1];
      return folder ? [...section.matchAll(/^\| `([\w.]+)`/gm)].map(([, name]) => `${folder}/${name}`) : [];
    })
    .sort();
};

const DOCS_COMPONENTS = '@porsche-design-system/docs-components/';
const STOREFRONT_COMPONENTS = '@/components/mdx/';

/** The components with a contract in `@porsche-design-system/docs-components`: `content/Notification`, … */
const contracts = getComponentPaths();

/** Every import of a component by MDX, with the folder it names: `content/Notification`. */
const componentImports = getMdxFiles().flatMap((file) =>
  getImportSources(file)
    .filter((source) => source.startsWith('@/components/') || source.startsWith(DOCS_COMPONENTS))
    .map((source) => ({
      file: toRelativePath(file),
      source,
      folder: source.replace(DOCS_COMPONENTS, '').replace(STOREFRONT_COMPONENTS, ''),
    }))
);

const storefrontImports = fs
  .readdirSync(mdxComponentsDir, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file))
  .flatMap((file) =>
    Array.from(
      fs.readFileSync(path.join(mdxComponentsDir, file), 'utf8').matchAll(/from '(@\/[^']+)'/g),
      ([, source]) => ({ file, source })
    )
  );

describe('MDX components', () => {
  it('are imported by MDX from the package, by the path of their folder: <topic>/<Name>', () => {
    const invalidImports = componentImports.filter(({ folder }) => !componentFolders.includes(folder));

    expect(
      invalidImports.map(({ file, source }) => `${file}: ${source}`),
      'MDX imports components only from their folder, not their modules, the helpers or elements/.'
    ).toEqual([]);
  });

  it('each have a folder with a module of the same name and an index', () => {
    expect(
      componentFolders.filter((folder) => {
        const name = path.basename(folder);
        return (
          !fs.existsSync(path.join(mdxComponentsDir, folder, 'index.ts')) ||
          !['tsx', 'ts'].some((ext) => fs.existsSync(path.join(mdxComponentsDir, folder, `${name}.${ext}`)))
        );
      })
    ).toEqual([]);
  });

  it('are imported from @porsche-design-system/docs-components once they have a contract there', () => {
    expect(
      componentImports
        .filter(({ source, folder }) => source.startsWith(STOREFRONT_COMPONENTS) && contracts.includes(folder))
        .map(({ file, source }) => `${file}: ${source}`),
      'The Storefront aliases the package to its React implementation; the Markdown build needs the package.'
    ).toEqual([]);
  });

  it('implement each contract of @porsche-design-system/docs-components in the folder of the same path', () => {
    const unimplemented = contracts.flatMap((folder) => {
      const contract = fs.readFileSync(path.join(docsComponentsDir, folder, 'index.ts'), 'utf8');
      const names = Array.from(contract.matchAll(/export \{([^}]+)\}/g), ([, list]) => list)
        .flatMap((list) => list.split(','))
        .map((name) => name.trim())
        // Components, not types (`type …`) or constants (`ALL_CAPS`); `A11yIntegrationExamples` starts with `A11`.
        .filter((name) => /^[A-Z][A-Za-z\d]*[a-z]/.test(name));
      const file = path.join(mdxComponentsDir, folder, `${path.basename(folder)}.tsx`);
      const source = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      return names
        .filter(
          (name) =>
            !new RegExp(`export const ${name}: (Async)?ReactComponentOf<\\s*typeof ${name}Contract[,>]`).test(source)
        )
        .map((name) => `${folder}: ${name}`);
    });

    expect(
      unimplemented,
      'Type the React implementation against its contract: `export const <Name>: ReactComponentOf<typeof <Name>Contract> = …`.'
    ).toEqual([]);
  });

  it('import only types from the paths Next aliases to them', () => {
    const runtimeImports = fs
      .readdirSync(mdxComponentsDir, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file))
      .flatMap((file) =>
        Array.from(
          fs
            .readFileSync(path.join(mdxComponentsDir, file), 'utf8')
            .matchAll(/^import (?!type )[^;]* from '([^']+)';/gm),
          ([, source]) => ({ file, source })
        )
      )
      .filter(({ source }) => contracts.includes(source.replace(DOCS_COMPONENTS, '')));

    expect(
      runtimeImports.map(({ file, source }) => `${file}: ${source}`),
      'Next resolves these to the React implementations; import values from `<path>/data` instead.'
    ).toEqual([]);
  });

  it('are all used by MDX', () => {
    const usedFolders = new Set(componentImports.map(({ folder }) => folder));

    expect(componentFolders.filter((folder) => !usedFolders.has(folder))).toEqual([]);
  });

  it('and their helpers are all listed in the inventory of the README, under their topic', () => {
    expect(getInventory()).toEqual([...componentFolders, ...helpers].sort());
  });

  it('depend only on the Storefront modules listed here', () => {
    const undeclared = storefrontImports.filter(
      ({ source }) =>
        !STOREFRONT_DEPENDENCIES.some((dependency) =>
          dependency.endsWith('/') ? source.startsWith(dependency) : source === dependency
        )
    );

    expect(
      undeclared.map(({ file, source }) => `${file}: ${source}`),
      'Import other MDX components relatively; add a new Storefront dependency to STOREFRONT_DEPENDENCIES on purpose.'
    ).toEqual([]);
  });
});
