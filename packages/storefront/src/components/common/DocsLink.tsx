import Link from 'next/link';
import type { ComponentProps } from 'react';
import type { DocsHref } from '@/links';

type DocsLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  /**
   * A Storefront route, optionally with an anchor, without a trailing slash: `/components/button/usage#do`. Or an anchor
   * on the current page: `#do`, or an external URL: `https://…`, `mailto:…`.
   */
  href: DocsHref | `#${string}` | `${'http' | 'https' | 'mailto'}:${string}`;
};

/**
 * The Storefront's only link: `next/link` limited to its routes, so a link to a page that doesn't exist fails the
 * typecheck, and with the base path the Storefront is deployed under. Biome forbids importing `next/link` anywhere
 * else.
 */
export const DocsLink = ({ href, ...props }: DocsLinkProps) => <Link href={href} {...props} />;
