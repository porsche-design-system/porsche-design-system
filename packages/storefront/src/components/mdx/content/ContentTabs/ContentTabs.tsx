'use client';

import { PTabs, PTabsItem } from '@porsche-design-system/components-react/ssr';
import type {
  ContentTab as ContentTabContract,
  ContentTabs as ContentTabsContract,
} from '@porsche-design-system/docs-components/content/ContentTabs';
import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import type { ReactComponentOf } from '@/models/docsComponents';

type ContentTabProps = { label: string; children?: ReactNode };

/** Renders its children; `ContentTabs` reads its label. */
export const ContentTab: ReactComponentOf<typeof ContentTabContract> = ({ children }) => <>{children}</>;

/** Tabs, one per `ContentTab`. */
export const ContentTabs: ReactComponentOf<typeof ContentTabsContract> = ({ label, children }) => {
  const tabs = Children.toArray(children).filter(
    (child): child is ReactElement<ContentTabProps> =>
      isValidElement<ContentTabProps>(child) && typeof child.props.label === 'string'
  );

  if (tabs.length === 0) {
    return null;
  }

  return (
    <PTabs className="my-fluid-md" aria={{ 'aria-label': label }} compact={true}>
      {tabs.map((tab) => (
        <PTabsItem key={tab.props.label} label={tab.props.label}>
          {tab.props.children}
        </PTabsItem>
      ))}
    </PTabs>
  );
};
