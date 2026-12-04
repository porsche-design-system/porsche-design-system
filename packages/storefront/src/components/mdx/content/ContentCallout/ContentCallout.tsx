import { PIcon, PText } from '@porsche-design-system/components-react/ssr';
import type { ContentCallout as ContentCalloutContract } from '@porsche-design-system/docs-components/content/ContentCallout';
import type { ReactComponentOf } from '@/models/docsComponents';

/** An `aside` named by its title. */
export const ContentCallout: ReactComponentOf<typeof ContentCalloutContract> = ({ title, icon, children }) => (
  <aside
    className="my-fluid-md p-fluid-md rounded-3xl bg-info-frosted-soft forced-colors:outline [&>*:last-child]:mb-0"
    aria-label={title}
  >
    <div className="flex items-center gap-static-xs">
      {icon && <PIcon name={icon} color="info" />}
      <PText weight="semibold">{title}</PText>
    </div>
    {children}
  </aside>
);
