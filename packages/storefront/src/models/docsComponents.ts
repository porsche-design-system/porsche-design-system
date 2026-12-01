import type { MarkdownComponent } from '@porsche-design-system/docs-components/markdown';
import type { ReactElement, ReactNode } from 'react';

/** A contract's props for React: its `children` are React nodes. */
type ReactPropsOf<P> = { [K in keyof P]: K extends 'children' ? ReactNode : P[K] };

/**
 * The React implementation of a component of `@porsche-design-system/docs-components`, which takes the props of its
 * contract. Typing an implementation with it fails the typecheck when it reads a prop the contract doesn't have:
 *
 * ```ts
 * import type { Notification as NotificationContract } from '@porsche-design-system/docs-components/content/Notification';
 *
 * export const Notification: ReactComponentOf<typeof NotificationContract> = ({ heading, children }) => …;
 * ```
 */
export type ReactComponentOf<Contract> =
  Contract extends MarkdownComponent<infer P> ? (props: ReactPropsOf<P>) => ReactElement | null : never;
