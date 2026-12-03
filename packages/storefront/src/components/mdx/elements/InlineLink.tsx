import { PLinkPure } from '@porsche-design-system/components-react/ssr';
import type { AnchorHTMLAttributes, ComponentProps } from 'react';
import { DocsLink } from '@/components/common/DocsLink';
import { withBasePath } from '@/utils/getBasePath';

/** A path from the root that names a file, e.g. `/assets/compulsory-statement.txt`: routes have no file extension. */
const FILE = /^\/[^?#]*\.[a-z\d]+(?:[?#].*)?$/i;

type InlineLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: ComponentProps<typeof DocsLink>['href'];
};

/**
 * A link within prose, underlined and without an icon. Markdown links in MDX render through it as well. A file, such
 * as `/assets/compulsory-statement.txt`, is a plain anchor with the base path: `next/link` would treat it as a route.
 */
export const InlineLink = ({ href, children, ...props }: InlineLinkProps) => (
  <PLinkPure icon="none" underline={true}>
    {FILE.test(href) ? (
      <a href={withBasePath(href as `/${string}`)} {...props}>
        {children}
      </a>
    ) : (
      <DocsLink href={href} {...props}>
        {children}
      </DocsLink>
    )}
  </PLinkPure>
);
