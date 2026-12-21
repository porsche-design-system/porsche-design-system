import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/modal/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/modal/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/modal/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const modalMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [
      'components/modal/accessibility/aria-on-component-host-vs-aria-prop',
      'components/modal/accessibility/dialog-label-on-component-host-vs-header-slot',
      'components/modal/accessibility/modal-trigger-without-popup-semantics-or-context',
    ],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-modal'],
} satisfies ComponentDocsMeta<'p-modal'>;
