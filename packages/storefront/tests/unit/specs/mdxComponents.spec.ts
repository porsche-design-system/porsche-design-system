import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getImportSources, getMdxFiles, toRelativePath } from '../helpers/mdxDocs';

/** The components of `@porsche-design-system/docs-components`, each with both of its implementations. */
const componentsDir = path.resolve(import.meta.dirname, '../../../projects/docs-components/src/components');
/** What Markdown syntax renders to, through `mdx-components.tsx`; MDX doesn't import it. */
const ELEMENTS = 'elements';

/**
 * The Storefront modules the React implementations may depend on, so a new dependency is a deliberate choice; an entry
 * ending in `/` allows a folder.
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
  fs.readdirSync(path.join(componentsDir, ...segments), { withFileTypes: true });

const read = (file: string) => fs.readFileSync(path.join(componentsDir, file), 'utf8');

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

/** Every module of the components, by its path: `content/Notification/Notification.md.ts`, … */
const modules = fs
  .readdirSync(componentsDir, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file))
  .sort();

/** The modules the Markdown build loads: the Markdown implementations, the contracts and the helpers of both. */
const isMarkdownSide = (file: string) => /\.(md|contract)\.ts$/.test(file);

/** The modules a module imports or re-exports, not those its comments name. */
const importsOf = (file: string) =>
  Array.from(read(file).matchAll(/^(?:import|export)\b[^;]*?\bfrom '([^']+)'/gm), ([, source]) => source);

/** The values a module exports: `Notification`, `tableOfContents`, … */
const exportsOf = (file: string) =>
  Array.from(read(file).matchAll(/^export (?:const|function|async function|class) (\w+)/gm), ([, name]) => name);

/** Components, not helpers (`tableOfContents`) or constants (`ALL_CAPS`); `A11yIntegrationExamples` starts with `A11`. */
const isComponentName = (name: string) => /^[A-Z][A-Za-z\d]*[a-z]/.test(name);

/** The first column of the tables of each `### topic/` section of the README: `Notification`, `FrameworkContent.tsx`. */
const getInventory = () =>
  read('README.md')
    .split(/^### /m)
    .slice(1)
    .flatMap((section) => {
      const folder = /^`(\w+)\/`/.exec(section)?.[1];
      return folder ? [...section.matchAll(/^\| `([\w.]+)`/gm)].map(([, name]) => `${folder}/${name}`) : [];
    })
    .sort();

const DOCS_COMPONENTS = '@porsche-design-system/docs-components/';

/** Every import of a component by MDX, with the folder it names: `content/Notification`. */
const componentImports = getMdxFiles().flatMap((file) =>
  getImportSources(file)
    .filter((source) => source.startsWith('@/components/') || source.startsWith(DOCS_COMPONENTS))
    .map((source) => ({ file: toRelativePath(file), source, folder: source.replace(DOCS_COMPONENTS, '') }))
);

describe('MDX components', () => {
  it('are imported by MDX from the package, by the path of their folder: <topic>/<Name>', () => {
    const invalidImports = componentImports.filter(({ folder }) => !componentFolders.includes(folder));

    expect(
      invalidImports.map(({ file, source }) => `${file}: ${source}`),
      'MDX imports components only from their folder, not their modules, the helpers or elements/.'
    ).toEqual([]);
  });

  it('each have a folder with a Markdown and a React implementation of its name, and no index', () => {
    expect(
      componentFolders.filter((folder) => {
        const name = path.basename(folder);
        const files = readDir(folder).map((entry) => entry.name);
        return !files.includes(`${name}.md.ts`) || !files.includes(`${name}.tsx`) || files.includes('index.ts');
      }),
      'The exports of the package resolve `<topic>/<Name>` to `<Name>.md.ts` for Markdown and to `<Name>.tsx` for React.'
    ).toEqual([]);
  });

  it('export the same components from both implementations, and nothing else from React', () => {
    const different = componentFolders.flatMap((folder) => {
      const name = path.basename(folder);
      const markdown = exportsOf(`${folder}/${name}.md.ts`).filter(isComponentName).sort();
      const react = exportsOf(`${folder}/${name}.tsx`).sort();
      return markdown.join() === react.join() ? [] : [`${folder}: Markdown ${markdown}, React ${react}`];
    });

    expect(
      different,
      'MDX gets what `<Name>.tsx` exports in the Storefront and what `<Name>.md.ts` exports in Markdown.'
    ).toEqual([]);
  });

  it('take the props of both implementations from their contract', () => {
    const untyped = componentFolders.flatMap((folder) => {
      const name = path.basename(folder);
      const markdown = read(`${folder}/${name}.md.ts`);
      const react = read(`${folder}/${name}.tsx`);
      const contractFile = `${folder}/${name}.contract.ts`;
      const contract = modules.includes(contractFile) ? read(contractFile) : '';
      // `export const Notification = defineMarkdownComponent<NotificationProps>(`; `object` for a component without props.
      return Array.from(markdown.matchAll(/^export const (\w+) = \w+<(\w+)>\(/gm), ([, component, props]) => ({
        component,
        props,
      }))
        .filter(
          ({ props }) =>
            props !== 'object' &&
            !(new RegExp(`^export type ${props}\\b`, 'm').test(contract) && react.includes(`ReactProps<${props}`))
        )
        .map(({ component, props }) => `${folder}: ${component} (${props})`);
    });

    expect(
      untyped,
      'Declare the props in `<Name>.contract.ts` and take them in React as `ReactProps<…Props>`.'
    ).toEqual([]);
  });

  it('keep React and the Storefront out of the modules the Markdown build loads', () => {
    const isAllowed = (file: string, source: string) => {
      if (source.startsWith('.')) {
        const target = path.join(path.dirname(file), source);
        // A contract is what both implementations share, so it reaches neither of them.
        return (
          /\.contract$/.test(target) ||
          (!file.endsWith('.contract.ts') && /(\.md|^\.\.\/renderer\/[\w-]+)$/.test(target))
        );
      }
      return (
        !source.startsWith('@/') &&
        !/^react(-dom)?(\/|$)/.test(source) &&
        !source.startsWith('@porsche-design-system/components-react') &&
        !(file.endsWith('.contract.ts') && source.startsWith('mdast'))
      );
    };
    const leaks = modules.filter(isMarkdownSide).flatMap((file) =>
      importsOf(file)
        .filter((source) => !isAllowed(file, source))
        .map((source) => `${file}: ${source}`)
    );

    expect(
      leaks,
      'A `*.md.ts` module imports contracts, other `*.md.ts` modules and the renderer; a `*.contract.ts` module only contracts.'
    ).toEqual([]);
  });

  it('name every module the Markdown build loads `*.md.ts` or `*.contract.ts`', () => {
    const reactSide = modules.filter((file) => !isMarkdownSide(file));

    expect(
      reactSide.filter((file) =>
        importsOf(file).some((source) => /\/renderer\//.test(source) || source.startsWith('mdast'))
      ),
      'A module that renders Markdown is typechecked and loaded without React; name it `*.md.ts`.'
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
    const undeclared = modules
      .filter((file) => !isMarkdownSide(file))
      .flatMap((file) =>
        importsOf(file)
          .filter((source) => source.startsWith('@/'))
          .map((source) => ({ file, source }))
      )
      .filter(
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
