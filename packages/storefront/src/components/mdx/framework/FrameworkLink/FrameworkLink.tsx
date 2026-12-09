import type { FrameworkLink as FrameworkLinkContract } from '@porsche-design-system/docs-components/framework/FrameworkLink';
import { type FrameworkRenderContext, resolveFrameworkValues } from '@porsche-design-system/shared';
import type { ReactNode } from 'react';
import type { DocsHref } from '@/links';
import type { ReactComponentOf } from '@/models/docsComponents';
import { InlineLink } from '../../elements/InlineLink';
import { FrameworkContent } from '../FrameworkContent';

/** A route of the Storefront, typed, where the contract takes any string. */
type FrameworkLinkProps = { href: (context: FrameworkRenderContext) => DocsHref; children: ReactNode };

/** Follows the selected framework. */
export const FrameworkLink: ReactComponentOf<typeof FrameworkLinkContract, FrameworkLinkProps> = ({
  href,
  children,
}) => (
  <FrameworkContent
    content={resolveFrameworkValues((context) => <InlineLink href={href(context)}>{children}</InlineLink>)}
  />
);
