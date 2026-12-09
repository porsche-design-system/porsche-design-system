import { FRAMEWORKS, type Framework, frameworkNameMap } from '@porsche-design-system/shared';

/** Next.js is offered as a tab variant of React where a page has Next.js specific content. */
export const FRAMEWORKS_WITH_NEXT = [...FRAMEWORKS, 'next'] as const;
export type FrameworkWithNext = (typeof FRAMEWORKS_WITH_NEXT)[number];

export const isFrameworkWithNext = (value: unknown): value is FrameworkWithNext =>
  FRAMEWORKS_WITH_NEXT.includes(value as FrameworkWithNext);

export const frameworkWithNextNameMap = {
  ...frameworkNameMap,
  next: 'Next',
} as const satisfies Record<FrameworkWithNext, string>;

/** Next.js builds on the React package, so it shares everything that is framework- rather than tab-specific. */
export const resolveFramework = (framework: FrameworkWithNext): Framework =>
  framework === 'next' ? 'react' : framework;
