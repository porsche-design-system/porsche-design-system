import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/link-tile/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/link-tile/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/link-tile/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const linkTileMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [
      'components/link-tile/accessibility/aria-on-component-host-vs-aria-prop',
      'components/link-tile/accessibility/vague-link-label-without-context',
    ],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-link-tile'],
} satisfies ComponentDocsMeta<'p-link-tile'>;
