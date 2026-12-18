import type { IssueType, KnipConfig, WorkspaceProjectConfig } from 'knip';

type Workspace = WorkspaceProjectConfig & { entry?: string[] };

const ENABLED_ISSUE_TYPES: IssueType[] = ['files'];

// A workspace that sets its own entry loses knip's default entry patterns, so each one lists them again.
const DEFAULT_ENTRY = [
  '{index,cli,main}.{js,cjs,mjs,jsx,ts,cts,mts,tsx}',
  'src/{index,cli,main}.{js,cjs,mjs,jsx,ts,cts,mts,tsx}',
];

const workspaces: Record<string, Workspace> = {
  'packages/examples/projects/stories': {
    entry: [...DEFAULT_ENTRY, 'src/**/{story,meta,example}.ts'],
  },
  'packages/examples/projects/framework': {
    entry: [...DEFAULT_ENTRY, 'src/**/meta.ts'],
  },
  'packages/components-angular': {
    entry: [...DEFAULT_ENTRY, 'projects/angular-wrapper/src/*/index.ts', 'projects/angular-wrapper/src/utils.ts'],
  },
  'packages/components-react': {
    entry: [
      ...DEFAULT_ENTRY,
      'projects/react-wrapper/src/*/index.ts',
      'projects/react-wrapper/src/BaseProps.ts',
      'projects/react-wrapper/bin/*.ts',
      'src/pollComponentsReady.ts',
    ],
  },
  'packages/components-vue': {
    entry: [...DEFAULT_ENTRY, 'projects/vue-wrapper/src/*/index.ts'],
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
  },
  'packages/components-react/projects/nextjs': {
    // Its only importer app/streaming/page.tsx is tracked, but .gitignore ignores app/*/ and knip skips ignored paths.
    entry: [...DEFAULT_ENTRY, 'components/AsyncTest.tsx'],
  },
  'packages/examples/projects/pages': {
    // The build script reads it by path and copies it next to every page.
    entry: [...DEFAULT_ENTRY, 'src/style.css'],
  },
  'packages/storefront': {
    // WebStorm reads its path alias. No code imports it.
    entry: [...DEFAULT_ENTRY, 'webStorm.config.js'],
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
  ignoreIssues: {
    // Its declaration file ships, decision 7.
    'packages/components-js/projects/partials/src/dsr-ponyfill.ts': ['files'],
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
