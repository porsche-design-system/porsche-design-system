import { type FrameworkRenderContext, resolveFrameworkValues } from '@porsche-design-system/shared';
import type { ReactNode } from 'react';
import type { DocsHref } from '@/links';
import type { ReactProps } from '../../../react';
import { InlineLink } from '../../elements/InlineLink';
import { FrameworkContent } from '../FrameworkContent';
import type { FrameworkLinkProps } from './FrameworkLink.contract';

/** A route of the Storefront, typed, where the contract takes any string. */
type FrameworkLinkReactProps = { href: (context: FrameworkRenderContext) => DocsHref; children: ReactNode };

/** Follows the selected framework. */
export const FrameworkLink = ({ href, children }: ReactProps<FrameworkLinkProps, FrameworkLinkReactProps>) => (
  <FrameworkContent
    content={resolveFrameworkValues((context) => <InlineLink href={href(context)}>{children}</InlineLink>)}
  />
);
