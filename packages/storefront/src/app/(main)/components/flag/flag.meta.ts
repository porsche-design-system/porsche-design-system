import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/flag/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/flag/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/flag/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const flagMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [
      'components/flag/accessibility/informative-flag-without-accessible-name',
      'components/flag/accessibility/decorative-flag-with-redundant-label',
    ],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-flag'],
} satisfies ComponentDocsMeta<'p-flag'>;
