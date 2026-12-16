import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/ai-tag/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/ai-tag/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/ai-tag/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const aiTagMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-ai-tag'],
} satisfies ComponentDocsMeta<'p-ai-tag'>;
