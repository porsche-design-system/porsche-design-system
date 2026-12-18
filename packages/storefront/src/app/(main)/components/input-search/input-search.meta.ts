import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/input-search/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/input-search/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/input-search/configurator/introduction.mdx';
import AriaComboboxDescription from '@/app/(main)/components/input-search/examples/aria-combobox/example.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const inputSearchMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [
      'components/input-search/accessibility/placeholder-used-as-the-only-label',
      'components/input-search/accessibility/aria-on-component-host-vs-aria-prop',
      'components/input-search/accessibility/hidden-label-without-accessible-name',
      'components/input-search/accessibility/validation-feedback-via-state-and-message-api',
    ],
    tests: AccessibilityTests,
  },
  notes: {
    ariaCombobox: {
      name: 'Used as a Combobox',
      description: AriaComboboxDescription,
    },
  },
  api: componentMeta['p-input-search'],
} satisfies ComponentDocsMeta<'p-input-search'>;
