import type { StorefrontOnly as StorefrontOnlyContract } from '@porsche-design-system/docs-components/structure/StorefrontOnly';
import type { ReactComponentOf } from '@/models/docsComponents';

/** Its content, as it is. */
export const StorefrontOnly: ReactComponentOf<typeof StorefrontOnlyContract> = ({ children }) => <>{children}</>;
