import { PInlineNotification } from '@porsche-design-system/components-react/ssr';
import type { ReactProps } from '../../../react';
import { FrameworkContent } from '../../framework/FrameworkContent';
import type { NotificationProps } from './Notification.contract';

/** With `frameworks`, shown only while one of them is selected. */
export const Notification = ({
  heading = '',
  headingTag = 'h2',
  state = 'info',
  frameworks,
  children,
}: ReactProps<NotificationProps>) => {
  const notification = (
    <PInlineNotification heading={heading} headingTag={headingTag} state={state} dismissButton={false}>
      {children}
    </PInlineNotification>
  );

  return frameworks ? (
    <FrameworkContent content={Object.fromEntries(frameworks.map((framework) => [framework, notification]))} />
  ) : (
    notification
  );
};
