import { PLinkPure } from '@porsche-design-system/components-react/ssr';
import type { ComponentProps } from 'react';
import { DocsLink } from '@/components/common/DocsLink';
import { withBasePath } from '@/utils/getBasePath';

/** A path from the root that names a file, e.g. `/assets/compulsory-statement.txt`: routes have no file extension. */
const FILE = /^\/[^?#]*\.[a-z\d]+(?:[?#].*)?$/i;

/**
 * A link within prose, underlined and without an icon. Markdown links in MDX render through it as well. A file, such
 * as `/assets/compulsory-statement.txt`, is a plain anchor with the base path: `next/link` would treat it as a route.
 */
export const InlineLink = ({ href, children, ...props }: ComponentProps<typeof DocsLink>) => (
  <PLinkPure icon="none" underline={true}>
    {FILE.test(href) ? (
      <a href={withBasePath(href as `/${string}`)}>{children}</a>
    ) : (
      <DocsLink href={href} {...props}>
        {children}
      </DocsLink>
    )}
  </PLinkPure>
);
