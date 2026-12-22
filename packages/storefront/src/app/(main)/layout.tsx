import type { PropsWithChildren } from 'react';
import Tabs from '@/components/common/Tabs';

export default function MainLayout({ children }: PropsWithChildren) {
  return (
    // The focus ring of the section is drawn around the `H1`, not around the whole page.
    <section
      id="main-content"
      aria-labelledby="main-heading"
      className="col-[wide] group/main outline-none"
      tabIndex={-1}
    >
      <Tabs />
      {children}
    </section>
  );
}
