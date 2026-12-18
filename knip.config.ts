import type { IssueType, KnipConfig, WorkspaceProjectConfig } from 'knip';

type Workspace = WorkspaceProjectConfig & { entry?: string[] };

const ENABLED_ISSUE_TYPES: IssueType[] = [
  'files',
  'dependencies',
  'devDependencies',
  'optionalPeerDependencies',
  'unlisted',
  'binaries',
  'unresolved',
];

// A workspace that sets its own entry loses knip's default entry patterns, so each one lists them again.
const DEFAULT_ENTRY = [
  '{index,cli,main}.{js,cjs,mjs,jsx,ts,cts,mts,tsx}',
  'src/{index,cli,main}.{js,cjs,mjs,jsx,ts,cts,mts,tsx}',
];

const workspaces: Record<string, Workspace> = {
  '.': {
    ignoreDependencies: [
      // docs/dependencies.md says "Do not remove it while instantsearch.js depends on preact@^10". PR #4910 ends that.
      'preact',
      // 248bfd3a4d declares it in the root so npm hoists it for components-angular.
      'karma',
      // 7936880dfd moved it to the root on purpose.
      '@vanilla-extract/rollup-plugin',
      // The serve-cdn and serve-dummyassets bundles require it at the top, as rollup hoists the lazy require of union.
      'spdy',
    ],
  },
  'packages/examples/projects/stories': {
    entry: [...DEFAULT_ENTRY, 'src/**/{story,meta,example}.ts'],
    // The example.mdx files import it, and knip does not read them.
    ignoreDependencies: ['@porsche-design-system/docs-components'],
  },
  'packages/examples/projects/framework': {
    entry: [...DEFAULT_ENTRY, 'src/**/meta.ts'],
    ignoreDependencies: [
      // The example.mdx files import it, and knip does not read them.
      '@porsche-design-system/docs-components',
      // The previews generated into the git-ignored generated folder import these.
      '@porsche-design-system/components-react',
      '@types/react',
      'ag-grid-community',
      'ag-grid-react',
      'react',
    ],
  },
  'packages/components-angular': {
    entry: [...DEFAULT_ENTRY, 'projects/angular-wrapper/src/*/index.ts', 'projects/angular-wrapper/src/utils.ts'],
    // Editors load it from node_modules.
    ignoreDependencies: ['@angular/language-service'],
    // The root postinstall:bin-links links it into node_modules/.bin.
    ignoreBinaries: ['serve-dummyassets'],
  },
  'packages/components-angular/dist/angular-wrapper': {
    // Its published manifest stays byte-identical, decision 7.
    ignoreDependencies: ['tslib'],
  },
  'packages/components-js/dist/components-wrapper': {
    // Its published manifest stays byte-identical, decision 7.
    ignoreDependencies: ['ag-grid-community'],
  },
  'packages/components-react': {
    entry: [
      ...DEFAULT_ENTRY,
      'projects/react-wrapper/src/*/index.ts',
      'projects/react-wrapper/src/BaseProps.ts',
      'projects/react-wrapper/bin/*.ts',
      'src/pollComponentsReady.ts',
    ],
    // The published Remix bin resolves it in the consumer's install.
    ignoreDependencies: ['@remix-run/dev'],
    // The root postinstall:bin-links links it into node_modules/.bin.
    ignoreBinaries: ['serve-dummyassets'],
  },
  'packages/components-react/projects/react-router': {
    // The root postinstall:bin-links links it into node_modules/.bin.
    ignoreBinaries: ['serve-dummyassets'],
  },
  'packages/components-vue': {
    entry: [...DEFAULT_ENTRY, 'projects/vue-wrapper/src/*/index.ts'],
    // The root postinstall:bin-links links it into node_modules/.bin.
    ignoreBinaries: ['serve-dummyassets'],
  },
  'packages/shared': {
    // The rollup copy step puts it in dist/css, which the ./css/styles.css export resolves to.
    entry: [...DEFAULT_ENTRY, 'src/css/styles.css'],
  },
  'packages/shared/projects/docs-components': {
    entry: [...DEFAULT_ENTRY, 'tests/unit/fixtures/**'],
  },
  'packages/shared/projects/testing': {
    entry: [...DEFAULT_ENTRY, 'tests/unit/fixtures/**'],
  },
  'packages/components': {
    entry: [
      ...DEFAULT_ENTRY,
      // cm.config.cjs names its build output. It is the source of the shipped componentsReady.
      'src/components-ready.ts',
      // The unit test config aliases @stencil/core to this file.
      'tests/unit/mocks/stencil-decorator.mocks.ts',
    ],
    // The root postinstall:bin-links links it into node_modules/.bin.
    ignoreBinaries: ['serve-cdn'],
  },
  'packages/components/projects/figma-code-connect': {
    entry: [
      ...DEFAULT_ENTRY,
      // Only the generated templates import these helpers, and generated/ is git-ignored.
      'figma/helpers/escape.ts',
      'figma/helpers/iconOf.ts',
      'figma/helpers/slotted.ts',
    ],
  },
  'packages/components-js': {
    // The components manager CLI loads this config by its file name.
    entry: [...DEFAULT_ENTRY, 'projects/components-wrapper/cm.config.cjs'],
    // The root postinstall:bin-links links them into node_modules/.bin.
    ignoreBinaries: ['prepare-vrt-snapshots', 'serve-dummyassets'],
  },
  'packages/components-react/projects/nextjs': {
    // Its only importer app/streaming/page.tsx is tracked, but .gitignore ignores app/*/ and knip skips ignored paths.
    entry: [...DEFAULT_ENTRY, 'components/AsyncTest.tsx'],
    // The root postinstall:bin-links links them into node_modules/.bin.
    ignoreBinaries: ['prepare-vrt-snapshots', 'serve-dummyassets'],
  },
  'packages/examples/projects/pages': {
    // The build script reads it by path and copies it next to every page.
    entry: [...DEFAULT_ENTRY, 'src/style.css'],
    // The root postinstall:bin-links links them into node_modules/.bin.
    ignoreBinaries: ['prepare-vrt-snapshots', 'serve-cdn'],
  },
  'packages/storefront': {
    // WebStorm reads its path alias. No code imports it.
    entry: [...DEFAULT_ENTRY, 'webStorm.config.js'],
    ignoreDependencies: [
      // PR #4910 removes the search code that imports them.
      'algoliasearch-helper',
      'instantsearch.js',
      // docs/dependencies.md "Nested project workspaces never get a node_modules directory" asks for it here.
      '@vitejs/plugin-react',
    ],
    // The root postinstall:bin-links links them into node_modules/.bin.
    ignoreBinaries: ['prepare-vrt-snapshots', 'serve-cdn'],
  },
  'packages/storefront/projects/stackblitz/src/angular': {
    // The AG Grid examples bundled into this starter import it.
    ignoreDependencies: ['ag-grid-community'],
  },
  'packages/storefront/projects/stackblitz/src/vue': {
    // The AG Grid examples bundled into this starter import it.
    ignoreDependencies: ['ag-grid-community'],
  },
  'packages/storefront/projects/skills': {
    // The four wrapper builds copy it by path into their bin folder.
    entry: [...DEFAULT_ENTRY, 'bin/pds-skill.js'],
  },
};

// Pass one runs before any build, so it leaves out what only exists or only loads after the build.
const preBuildOnly = {
  // These imports point at generated files.
  exclude: ['unresolved'],
  // preinstall fabricates these manifests by copying them from the wrapper projects.
  ignoreWorkspaces: [
    'packages/components-js/dist/components-wrapper',
    'packages/components-angular/dist/angular-wrapper',
    'packages/components-react/dist/react-wrapper',
    'packages/components-vue/dist/vue-wrapper',
  ],
  // These Vite configs import built packages and fail to load, so knip reads them as plain entry files.
  workspaces: {
    'packages/examples/projects/pages': { vite: { config: [] }, entry: ['vite.config.ts'] },
    'packages/components-js': { vite: { config: [] }, entry: ['vite.config.js'] },
    'packages/components-react': { vite: { config: [] }, entry: ['vite.config.ts'] },
    // Only the generated wrappers in the git-ignored src/lib import it.
    'packages/components-react/projects/react-ssr-wrapper': { entry: ['src/syncHydratedRef.ts'] },
    // A script names vite.config.app.mts, and the plugin loads it from there even with an empty config list.
    'packages/components-vue': { vite: false, entry: ['vite.config.app.mts'] },
    'packages/storefront/projects/stackblitz/src/react': { vite: { config: [] }, entry: ['vite.config.ts'] },
    'packages/storefront/projects/stackblitz/src/vanilla-js': { vite: { config: [] }, entry: ['vite.config.ts'] },
    'packages/storefront/projects/stackblitz/src/vue': { vite: { config: [] }, entry: ['vite.config.ts'] },
  } satisfies Record<string, Workspace>,
} satisfies KnipConfig;

const withPreBuildEntries = (additions: Record<string, Workspace>): Record<string, Workspace> => {
  const merged = { ...workspaces };
  for (const [name, { entry = [], ...rest }] of Object.entries(additions)) {
    merged[name] = { ...merged[name], ...rest, entry: [...(merged[name]?.entry ?? DEFAULT_ENTRY), ...entry] };
  }
  return merged;
};

export default {
  include: ENABLED_ISSUE_TYPES,
  // knip reads CSS only through its Tailwind plugin, which needs a Tailwind package in the workspace's own manifest.
  // Some workspaces take Tailwind from the root, see "Where a dependency is declared" in docs/dependencies.md.
  compilers: { css: (text: string) => [...text.matchAll(/(?<=@)import[^;]+/g)].join('\n') },
  ignoreIssues: {
    // Its declaration file ships, decision 7.
    'packages/styles/projects/emotion/src/font/deprecated/fontShared.ts': ['files'],
    // Its declaration file ships, decision 7.
    'packages/styles/projects/vanilla-extract/src/font/deprecated/fontShared.ts': ['files'],
  },
  workspaces,
  ...(process.env.KNIP_PRE_BUILD === '1'
    ? { ...preBuildOnly, workspaces: withPreBuildEntries(preBuildOnly.workspaces) }
    : {}),
} satisfies KnipConfig;
