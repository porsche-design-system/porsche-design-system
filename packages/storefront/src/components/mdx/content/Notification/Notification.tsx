import { PInlineNotification } from '@porsche-design-system/components-react/ssr';
import type { Notification as NotificationContract } from '@porsche-design-system/docs-components/content/Notification';
import type { ReactComponentOf } from '@/models/docsComponents';
import { FrameworkContent } from '../../framework/FrameworkContent';

/** With `frameworks`, shown only while one of them is selected. */
export const Notification: ReactComponentOf<typeof NotificationContract> = ({
  heading = '',
  headingTag = 'h2',
  state = 'info',
  frameworks,
  children,
}) => {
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
