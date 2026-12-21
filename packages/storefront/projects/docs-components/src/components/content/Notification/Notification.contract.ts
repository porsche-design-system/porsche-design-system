import type { Framework } from '@porsche-design-system/shared/models';

export type NotificationProps = {
  heading?: string;
  headingTag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  state?: 'warning' | 'error' | 'success' | 'info';
  /** Shows the notification only for these frameworks, e.g. for a React specific hint. */
  frameworks?: Framework[];
  children?: unknown;
};
