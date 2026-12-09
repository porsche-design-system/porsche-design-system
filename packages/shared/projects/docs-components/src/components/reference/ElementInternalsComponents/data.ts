import { componentMeta } from '@porsche-design-system/component-meta';
import type { TagName } from '@porsche-design-system/shared';

/** The components that take part in forms through `ElementInternals`, sorted by tag name. */
export const getElementInternalsTagNames = (): TagName[] =>
  (Object.keys(componentMeta) as TagName[]).filter((tagName) => componentMeta[tagName]?.hasElementInternals).sort();
