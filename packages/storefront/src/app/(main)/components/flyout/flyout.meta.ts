import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/flyout/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/flyout/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/flyout/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const flyoutMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [
      'components/flyout/accessibility/aria-on-trigger-button-host-vs-aria-prop',
      'components/flyout/accessibility/dialog-label-on-component-host-vs-header-slot',
      'components/flyout/accessibility/flyout-trigger-without-popup-semantics',
    ],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-flyout'],
} satisfies ComponentDocsMeta<'p-flyout'>;
