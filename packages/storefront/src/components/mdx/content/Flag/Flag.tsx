import { PFlag } from '@porsche-design-system/components-react/ssr';
import type { Flag as FlagContract } from '@porsche-design-system/docs-components/content/Flag';
import type { ReactComponentOf } from '@/models/docsComponents';

export const Flag: ReactComponentOf<typeof FlagContract> = ({ name }) => (
  <PFlag className="me-static-sm" name={name} size="inherit" />
);
