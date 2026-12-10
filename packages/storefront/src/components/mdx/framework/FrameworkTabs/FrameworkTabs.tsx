'use client';

import { PTabsBar, type TabsBarUpdateEventDetail } from '@porsche-design-system/components-react/ssr';
import type { FrameworkTabs as FrameworkTabsContract } from '@porsche-design-system/docs-components/framework/FrameworkTabs';
import { FRAMEWORKS } from '@porsche-design-system/shared';
import { useStorefrontFramework } from '@/hooks/useStorefrontFramework';
import type { ReactComponentOf } from '@/models/docsComponents';
import { FRAMEWORKS_WITH_NEXT, type FrameworkWithNext, frameworkWithNextNameMap } from '@/models/framework';

/**
 * Selection is held in the storefront-wide framework context, so every tab bar and code block stays in sync; components
 * that need the selection read it from `useStorefrontFramework` themselves.
 */
export const FrameworkTabs: ReactComponentOf<typeof FrameworkTabsContract> = ({ next, label, className }) => {
  const { storefrontFramework, framework, setStorefrontFramework } = useStorefrontFramework();
  const options: readonly FrameworkWithNext[] = next ? FRAMEWORKS_WITH_NEXT : FRAMEWORKS;
  // Next stays selected only while a page offers it, otherwise the framework it maps to takes over.
  const selectedFramework = options.includes(storefrontFramework) ? storefrontFramework : framework;

  return (
    <PTabsBar
      className={className ? `framework-select ${className}` : 'framework-select'}
      activeTabIndex={Math.max(options.indexOf(selectedFramework), 0)}
      compact={true}
      background="surface"
      onUpdate={(e: CustomEvent<TabsBarUpdateEventDetail>) => setStorefrontFramework(options[e.detail.activeTabIndex])}
      aria={{ 'aria-label': label }}
    >
      {options.map((option) => (
        <button key={option} type="button">
          {frameworkWithNextNameMap[option]}
        </button>
      ))}
    </PTabsBar>
  );
};
