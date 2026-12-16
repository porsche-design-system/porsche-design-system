import { componentMeta } from '@porsche-design-system/component-meta';
import AccessibilityOverview from '@/app/(main)/components/model-signature/accessibility/overview.mdx';
import AccessibilityTests from '@/app/(main)/components/model-signature/accessibility/tests.mdx';
import IntroductionDescription from '@/app/(main)/components/model-signature/configurator/introduction.mdx';
import type { ComponentDocsMeta } from '@/models/meta';

export const modelSignatureMeta = {
  introduction: IntroductionDescription,
  accessibility: {
    overview: AccessibilityOverview,
    examples: [],
    tests: AccessibilityTests,
  },
  api: componentMeta['p-model-signature'],
} satisfies ComponentDocsMeta<'p-model-signature'>;
