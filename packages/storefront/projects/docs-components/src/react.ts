import type { ReactNode } from 'react';

/** The props of a contract as React takes them: content, which a contract types as `unknown`, is React nodes. */
type WithReactContent<Props> = { [K in keyof Props]: unknown extends Props[K] ? ReactNode : Props[K] };

/**
 * The props of a component's React implementation, from the props of its contract:
 *
 * ```tsx
 * export const Notification = ({ heading, children }: ReactProps<NotificationProps>) => …;
 * ```
 *
 * `Narrowed` replaces them for an implementation that needs more than the contract describes, e.g. a typed route where
 * the contract takes a string, or an example module with its preview where the contract only needs its data. It has to
 * fit the contract, so the values a page passes satisfy both implementations.
 */
export type ReactProps<Props, Narrowed extends WithReactContent<Props> = WithReactContent<Props>> = Narrowed;
