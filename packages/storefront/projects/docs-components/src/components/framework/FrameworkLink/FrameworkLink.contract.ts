import type { FrameworkRenderContext } from '@porsche-design-system/shared/models';

export type FrameworkLinkProps = {
  /** Builds the route for a framework, e.g. ``({ framework }) => `/developing/${framework}/getting-started` ``. */
  href: (context: FrameworkRenderContext) => string;
  children: unknown;
};
