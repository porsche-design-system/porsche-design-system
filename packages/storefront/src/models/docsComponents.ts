import type { MarkdownComponent } from '@porsche-design-system/docs-components/markdown';
import type { ReactElement, ReactNode } from 'react';

/** A contract's props for React: content, which a contract types as `unknown` (e.g. `children`), is React nodes. */
type ReactPropsOf<P> = { [K in keyof P]: unknown extends P[K] ? ReactNode : P[K] };

/** The props of a contract of `@porsche-design-system/docs-components`, for React. */
export type ContractPropsOf<Contract> = Contract extends MarkdownComponent<infer P> ? ReactPropsOf<P> : never;

/**
 * The React implementation of a component of `@porsche-design-system/docs-components`, which takes the props of its
 * contract. Typing an implementation with it fails the typecheck when it reads a prop the contract doesn't have:
 *
 * ```ts
 * import type { Notification as NotificationContract } from '@porsche-design-system/docs-components/content/Notification';
 *
 * export const Notification: ReactComponentOf<typeof NotificationContract> = ({ heading, children }) => …;
 * ```
 *
 * `Props` narrows them for an implementation that needs more than the contract describes, e.g. an example module with
 * its preview where the contract only needs its data. It has to fit the contract, so the values a page passes satisfy
 * both implementations.
 */
export type ReactComponentOf<Contract, Props extends ContractPropsOf<Contract> = ContractPropsOf<Contract>> = (
  props: Props
) => ReactElement | null;

/** A `ReactComponentOf` that is an async Server Component, e.g. one that reads a file. */
export type AsyncReactComponentOf<Contract, Props extends ContractPropsOf<Contract> = ContractPropsOf<Contract>> = (
  props: Props
) => Promise<ReactElement | null>;
