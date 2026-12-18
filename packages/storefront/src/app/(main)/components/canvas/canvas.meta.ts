import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/canvas/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/canvas/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/canvas/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const canvasMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-canvas'],
} satisfies ComponentDocsMeta<'p-canvas'>;
