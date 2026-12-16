import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/carousel/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/carousel/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/carousel/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const carouselMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [
      'components/carousel/accessibility/aria-on-component-host-vs-aria-prop',
      'components/carousel/accessibility/carousel-without-skip-path-for-keyboard-users',
      'components/carousel/accessibility/vague-carousel-label',
    ],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-carousel'],
} satisfies ComponentDocsMeta<'p-carousel'>;
