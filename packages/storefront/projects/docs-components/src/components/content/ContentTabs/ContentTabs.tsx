'use client';

import { PTabs, PTabsItem } from '@porsche-design-system/components-react/ssr';
import { Children, isValidElement, type ReactElement } from 'react';
import type { ReactProps } from '../../../react';
import type { ContentTabProps, ContentTabsProps } from './ContentTabs.contract';

type ContentTabReactProps = ReactProps<ContentTabProps>;

/** Renders its children; `ContentTabs` reads its label. */
export const ContentTab = ({ children }: ContentTabReactProps) => <>{children}</>;

/** Tabs, one per `ContentTab`. */
export const ContentTabs = ({ label, children }: ReactProps<ContentTabsProps>) => {
  const tabs = Children.toArray(children).filter(
    (child): child is ReactElement<ContentTabReactProps> =>
      isValidElement<ContentTabReactProps>(child) && typeof child.props.label === 'string'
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
