import type { FrameworkRenderContext } from '@porsche-design-system/shared/models';
import { declareMarkdownComponent } from '../../../renderer/define';

export type FrameworkLinkProps = {
  /** Builds the route for a framework, e.g. ``({ framework }) => `/developing/${framework}/getting-started` ``. */
  href: (context: FrameworkRenderContext) => string;
  children: unknown;
};

/** Link whose route differs per framework. */
export const FrameworkLink = declareMarkdownComponent<FrameworkLinkProps>('FrameworkLink');
