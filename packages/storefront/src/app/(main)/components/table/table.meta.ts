import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/table/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/table/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/table/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const tableMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [
      'components/table/accessibility/data-table-without-caption',
      'components/table/accessibility/column-with-hidden-label',
    ],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-table'],
} satisfies ComponentDocsMeta<'p-table'>;
