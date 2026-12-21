import type { Framework } from '@porsche-design-system/shared/models';

export type FrameworkOnlyProps = {
  /** The frameworks the content is written for, e.g. `['react']`. */
  frameworks: Framework[];
  children?: unknown;
};
