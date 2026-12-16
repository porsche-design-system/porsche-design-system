import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/icon/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/icon/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/icon/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const iconMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [
      'components/icon/accessibility/meaningful-icon-without-accessible-name',
      'components/icon/accessibility/decorative-icon-with-redundant-label',
    ],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-icon'],
} satisfies ComponentDocsMeta<'p-icon'>;
