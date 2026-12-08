import { componentMeta } from '@porsche-design-system/component-meta';
import type { Framework, TagName, TagNameWithChunk } from '@porsche-design-system/shared';
import { capitalCase } from 'change-case';

/**
 * The Storefront's categories, their pages and the pages' tabs, as plain data: the navigation, the tabs and the search
 * index render it, and it can be read without React. `tests/unit/specs/sitemap.spec.ts` checks it against the pages in
 * `src/app`, in both directions.
 *
 * The keys are the segments of the paths: `sitemap.news.pages.changelog` is `/news/changelog` (see `getPath`).
 */

/**
 * `markdown`: written as Markdown next to its HTML and listed in `llms.txt` (`scripts/buildMarkdown.ts`). Set once every
 * component the page uses has a Markdown implementation; it goes once every page has one.
 */
export type Tab = { name: string; markdown?: boolean };

export type Page = {
  name: string;
  /** The component the page documents */
  tagName?: TagName;
  /**
   * The framework the page and its tabs are written for, e.g. `react` for the React Router guide. Its Markdown is written
   * for that framework only; every other page gets a variant per framework where its Markdown differs.
   */
  framework?: Framework;
  /** For a page without tabs, see `Tab`. */
  markdown?: boolean;
  tabs?: Record<string, Tab>;
};

export type Category = {
  name: string;
  /** What the category is for, heading its section in `llms.txt`. */
  description?: string;
  pages: Record<string, Page>;
};

/** Components without an Examples tab. Every other tab exists for every component. */
const COMPONENTS_WITHOUT_EXAMPLES: TagName[] = [
  'p-canvas',
  'p-pagination',
  'p-sheet',
  'p-switch',
  'p-tag-dismissible',
  'p-text-list',
  'p-toast',
];

/** The tabs of the component pages that are written as Markdown; the others follow (#4142). */
const COMPONENT_TABS_WITH_MARKDOWN: string[] = ['configurator', 'examples', 'usage', 'api'];

/** The tabs of every component page, in order. */
const COMPONENT_TABS = {
  configurator: 'Configurator',
  examples: 'Examples',
  usage: 'Usage',
  accessibility: 'Accessibility',
  api: 'API',
} as const;

const ACRONYMS = ['ai', 'url'];

/** `link-tile` → `Link Tile`, `input-url` → `Input URL` */
const getComponentName = (component: string): string =>
  component
    .split('-')
    .map((word) => (ACRONYMS.includes(word) ? word.toUpperCase() : capitalCase(word)))
    .join(' ');

type Slug<T> = T extends `p-${infer S}` ? S : never;

/**
 * Every component with a page of its own, deprecated ones last. Children like `p-optgroup` are documented on their
 * parent's page. Typed with every chunked component and every tab, so `DocsRoute` knows their routes.
 */
const getComponentPages = () =>
  Object.fromEntries(
    Object.entries(componentMeta)
      .filter(([, meta]) => meta.isChunked && !meta.requiredParent)
      .sort(([, a], [, b]) => Number(!!a.isDeprecated) - Number(!!b.isDeprecated))
      .map(([key]) => {
        const tagName = key as TagName;
        const component = key.replace(/^p-/, '');
        const tabs = Object.fromEntries(
          Object.entries(COMPONENT_TABS)
            .filter(([tab]) => tab !== 'examples' || !COMPONENTS_WITHOUT_EXAMPLES.includes(tagName))
            .map(([tab, name]) => [
              tab,
              { name, ...(COMPONENT_TABS_WITH_MARKDOWN.includes(tab) && { markdown: true }) },
            ])
        );
        return [component, { name: getComponentName(component), tagName, tabs }];
      })
  ) as Record<
    Slug<TagNameWithChunk>,
    { name: string; tagName: TagName; tabs: Partial<Record<keyof typeof COMPONENT_TABS, Tab>> }
  >;

export const sitemap = {
  news: {
    name: 'News',
    pages: {
      'migration-guide': {
        name: 'Migration Guide',
        tabs: {
          'porsche-design-system': { name: 'Porsche Design System', markdown: true },
          tailwindcss: { name: 'Tailwind CSS', markdown: true },
          scss: { name: 'SCSS', markdown: true },
          emotion: { name: 'Emotion', markdown: true },
          'vanilla-extract': { name: 'Vanilla Extract', markdown: true },
        },
      },
      changelog: { name: 'Changelog' },
      roadmap: { name: 'Roadmap', markdown: true },
    },
  },
  designing: {
    name: 'Designing',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
    },
  },
  developing: {
    name: 'Developing',
    description:
      'Set up the Porsche Design System in a new or existing project, or check an existing setup, with the guide for its framework and build tool.',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      angular: {
        name: 'Angular',
        framework: 'angular',
        tabs: {
          'getting-started': { name: 'Getting Started', markdown: true },
          demo: { name: 'Demo', markdown: true },
          form: { name: 'Form', markdown: true },
          testing: { name: 'Testing', markdown: true },
          advanced: { name: 'Advanced', markdown: true },
          faq: { name: 'FAQ', markdown: true },
        },
      },
      astro: {
        name: 'Astro',
        framework: 'vanilla-js',
        tabs: {
          'getting-started': { name: 'Getting Started', markdown: true },
          demo: { name: 'Demo', markdown: true },
          faq: { name: 'FAQ', markdown: true },
        },
      },
      'next-js': {
        name: 'Next.js',
        framework: 'react',
        tabs: {
          'getting-started': { name: 'Getting Started', markdown: true },
          form: { name: 'Form', markdown: true },
          demo: { name: 'Demo', markdown: true },
          testing: { name: 'Testing', markdown: true },
          advanced: { name: 'Advanced', markdown: true },
          faq: { name: 'FAQ', markdown: true },
        },
      },
      react: {
        name: 'React',
        framework: 'react',
        tabs: {
          'getting-started': { name: 'Getting Started', markdown: true },
          demo: { name: 'Demo', markdown: true },
          form: { name: 'Form', markdown: true },
          testing: { name: 'Testing', markdown: true },
          advanced: { name: 'Advanced', markdown: true },
          faq: { name: 'FAQ', markdown: true },
        },
      },
      'react-router': {
        name: 'React Router',
        framework: 'react',
        tabs: {
          'getting-started': { name: 'Getting Started', markdown: true },
          demo: { name: 'Demo', markdown: true },
          form: { name: 'Form', markdown: true },
          advanced: { name: 'Advanced', markdown: true },
          faq: { name: 'FAQ', markdown: true },
        },
      },
      remix: { name: 'Remix', markdown: true },
      'vanilla-js': {
        name: 'Vanilla JS',
        framework: 'vanilla-js',
        tabs: {
          'getting-started': { name: 'Getting Started', markdown: true },
          demo: { name: 'Demo', markdown: true },
          form: { name: 'Form', markdown: true },
          advanced: { name: 'Advanced', markdown: true },
          faq: { name: 'FAQ', markdown: true },
        },
      },
      vue: {
        name: 'Vue',
        framework: 'vue',
        tabs: {
          'getting-started': { name: 'Getting Started', markdown: true },
          demo: { name: 'Demo', markdown: true },
          form: { name: 'Form', markdown: true },
          testing: { name: 'Testing', markdown: true },
          advanced: { name: 'Advanced', markdown: true },
          faq: { name: 'FAQ', markdown: true },
        },
      },
      'components-ready': { name: 'Components Ready', markdown: true },
    },
  },
  skills: {
    name: 'Skills',
    pages: {
      introduction: {
        name: 'Introduction',
        tabs: {
          general: { name: 'General', markdown: true },
          installation: { name: 'Installation', markdown: true },
        },
      },
      knowledge: { name: 'Knowledge', markdown: true },
      'audit-deprecations': { name: 'Audit Deprecations', markdown: true },
    },
  },
  components: {
    name: 'Components',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      ...getComponentPages(),
    },
  },
  stylesheets: {
    name: 'Stylesheets',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      'css-variables': {
        name: 'CSS Variables',
        tabs: {
          introduction: { name: 'Introduction', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      'color-scheme': {
        name: 'Color Scheme',
        tabs: {
          introduction: { name: 'Introduction', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      'font-face': { name: 'Font Face', markdown: true },
      normalize: { name: 'Normalize', markdown: true },
    },
  },
  partials: {
    name: 'Partials',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      'component-chunk-links': { name: 'Component Chunk Links', markdown: true },
      'font-links': { name: 'Font Links', markdown: true },
      'icon-links': { name: 'Icon Links', markdown: true },
      'loader-script': { name: 'Loader Script', markdown: true },
      'meta-tags-and-icon-links': { name: 'Meta Tags And Icon Links', markdown: true },
    },
  },
  patterns: {
    name: 'Patterns',
    pages: {
      header: { name: 'Header', markdown: true },
      footer: { name: 'Footer', markdown: true },
      tile: { name: 'Tile', markdown: true },
      popover: { name: 'Popover', markdown: true },
      feedback: { name: 'Feedback', markdown: true },
      forms: { name: 'Forms', markdown: true },
      notifications: {
        name: 'Notifications',
        tabs: {
          introduction: { name: 'Introduction', markdown: true },
          'decision-tree': { name: 'Decision Tree', markdown: true },
        },
      },
    },
  },
  templates: {
    name: 'Templates',
    pages: {
      'landing-page': { name: 'Landing Page', markdown: true },
      'admin-panel': { name: 'Admin Panel', markdown: true },
      'personalized-mailing': { name: 'Personalized Mailing', markdown: true },
    },
  },
  tokens: {
    name: 'Tokens',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      blur: { name: 'Blur', markdown: true },
      border: { name: 'Border', markdown: true },
      breakpoint: { name: 'Breakpoint', markdown: true },
      color: { name: 'Color', markdown: true },
      font: { name: 'Font', markdown: true },
      gradient: { name: 'Gradient', markdown: true },
      motion: { name: 'Motion', markdown: true },
      shadow: { name: 'Shadow', markdown: true },
      spacing: { name: 'Spacing', markdown: true },
    },
  },
  tailwindcss: {
    name: 'Tailwind CSS',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      blur: {
        name: 'Blur',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      border: {
        name: 'Border',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      color: {
        name: 'Color',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      focus: {
        name: 'Focus',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
        },
      },
      gradient: {
        name: 'Gradient',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      grid: {
        name: 'Grid',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      'media-query': {
        name: 'Media Query',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      motion: {
        name: 'Motion',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      shadow: {
        name: 'Shadow',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      skeleton: {
        name: 'Skeleton',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      spacing: {
        name: 'Spacing',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      typography: {
        name: 'Typography',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
    },
  },
  scss: {
    name: 'SCSS',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      blur: {
        name: 'Blur',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      border: {
        name: 'Border',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      color: {
        name: 'Color',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      focus: {
        name: 'Focus',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      gradient: {
        name: 'Gradient',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      grid: {
        name: 'Grid',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      'media-query': {
        name: 'Media Query',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      motion: {
        name: 'Motion',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      shadow: {
        name: 'Shadow',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      skeleton: {
        name: 'Skeleton',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      spacing: {
        name: 'Spacing',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      typography: {
        name: 'Typography',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
    },
  },
  emotion: {
    name: 'Emotion',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      blur: {
        name: 'Blur',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      border: {
        name: 'Border',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      color: {
        name: 'Color',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      focus: {
        name: 'Focus',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      gradient: {
        name: 'Gradient',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      grid: {
        name: 'Grid',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      'media-query': {
        name: 'Media Query',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      motion: {
        name: 'Motion',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      shadow: {
        name: 'Shadow',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      skeleton: {
        name: 'Skeleton',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      spacing: {
        name: 'Spacing',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      typography: {
        name: 'Typography',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
    },
  },
  'vanilla-extract': {
    name: 'Vanilla Extract',
    pages: {
      introduction: { name: 'Introduction', markdown: true },
      blur: {
        name: 'Blur',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      border: {
        name: 'Border',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      color: {
        name: 'Color',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      focus: {
        name: 'Focus',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      gradient: {
        name: 'Gradient',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      grid: {
        name: 'Grid',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      'media-query': {
        name: 'Media Query',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      motion: {
        name: 'Motion',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      shadow: {
        name: 'Shadow',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      skeleton: {
        name: 'Skeleton',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      spacing: {
        name: 'Spacing',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
      typography: {
        name: 'Typography',
        tabs: {
          examples: { name: 'Examples', markdown: true },
          usage: { name: 'Usage', markdown: true },
          api: { name: 'API', markdown: true },
        },
      },
    },
  },
  'ag-grid': {
    name: 'AG Grid',
    pages: {
      theme: { name: 'Theme', markdown: true },
    },
  },
  'must-know': {
    name: 'Must Know',
    pages: {
      initialization: {
        name: 'Initialization',
        tabs: {
          introduction: { name: 'Introduction', markdown: true },
          'vanilla-js': { name: 'Vanilla JS', markdown: true },
          angular: { name: 'Angular', markdown: true },
          react: { name: 'React', markdown: true },
          vue: { name: 'Vue', markdown: true },
          'next-js': { name: 'Next JS', markdown: true },
          remix: { name: 'Remix', markdown: true },
        },
      },
      theme: { name: 'Theme', markdown: true },
      typography: { name: 'Typography', markdown: true },
      performance: {
        name: 'Performance',
        tabs: {
          cdn: { name: 'CDN', markdown: true },
          'loading-behaviour': { name: 'Loading Behaviour', markdown: true },
        },
      },
      accessibility: {
        name: 'Accessibility',
        tabs: {
          introduction: { name: 'Introduction', markdown: true },
          'dos-and-donts': { name: "Do's and Don'ts", markdown: true },
          'ai-agent-context': { name: 'AI Agent Context', markdown: true },
          'ai-accessibility-audit': { name: 'AI Accessibility Audit', markdown: true },
          statement: { name: 'Statement', markdown: true },
        },
      },
      security: {
        name: 'Security',
        tabs: {
          vulnerabilities: { name: 'Vulnerabilities', markdown: true },
          'content-security-policy': { name: 'Content Security Policy', markdown: true },
        },
      },
      'browser-compatibility': { name: 'Browser Compatibility', markdown: true },
      versioning: { name: 'Versioning', markdown: true },
      'definition-of-done': { name: 'Definition of Done', markdown: true },
    },
  },
  help: {
    name: 'Help',
    pages: {
      support: { name: 'Support', markdown: true },
      faq: { name: 'FAQ', markdown: true },
      'feature-request': { name: 'Feature Request', markdown: true },
      'bug-report': { name: 'Bug Report', markdown: true },
      contribution: { name: 'Contribution', markdown: true },
    },
  },
} satisfies Record<string, Category>;

/** `getPath('news', 'changelog')` → `/news/changelog` */
export const getPath = (category: string, page?: string, tab?: string): string =>
  `/${[category, page, tab].filter(Boolean).join('/')}`;

/**
 * Where a category or a page leads: its first page and that page's first tab. `/news` and `/news/migration-guide` lead
 * to `/news/migration-guide/porsche-design-system`.
 */
export const getLandingPath = (category: string, page?: string): string => {
  const { pages } = (sitemap as Record<string, Category>)[category];
  const pageKey = page ?? Object.keys(pages)[0];
  return getPath(category, pageKey, Object.keys(pages[pageKey].tabs ?? {})[0]);
};

/** Pages that are deliberately not part of the navigation but can be linked. */
export const ROUTES_WITHOUT_SITEMAP_ENTRY = ['/', '/accessibility-statement', '/license'] as const;

type Sitemap = typeof sitemap;

type PageRoute<C extends keyof Sitemap, P extends keyof Sitemap[C]['pages'] & string> =
  | `/${C}/${P}`
  | (Sitemap[C]['pages'][P] extends { tabs: infer T } ? `/${C}/${P}/${keyof T & string}` : never);

type CategoryRoute<C extends keyof Sitemap & string> =
  | `/${C}`
  | { [P in keyof Sitemap[C]['pages'] & string]: PageRoute<C, P> }[keyof Sitemap[C]['pages'] & string];

/** A route of the Storefront, without a trailing slash: `/components/button/usage`. */
export type DocsRoute =
  | { [C in keyof Sitemap & string]: CategoryRoute<C> }[keyof Sitemap & string]
  | (typeof ROUTES_WITHOUT_SITEMAP_ENTRY)[number];
