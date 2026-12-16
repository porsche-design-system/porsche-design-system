import { PHeading, PIcon } from '@porsche-design-system/components-react/ssr';
import { DocsLink } from '@/components/common/DocsLink';
import type { DocsHref } from '@/links';

type SearchRecommendationsProps = {
  onRecommendationClick: () => void;
};

export const SearchRecommendations = ({ onRecommendationClick }: SearchRecommendationsProps) => {
  const recommendations: { name: string; href: DocsHref }[] = [
    { name: 'Start Coding', href: '/developing/introduction#start-coding' },
    { name: 'Start Designing', href: '/designing/introduction#start-designing' },
    { name: 'Components', href: '/components/introduction' },
    { name: 'Tokens', href: '/tokens/introduction' },
    { name: 'Stylesheets', href: '/stylesheets/introduction' },
    { name: 'Patterns', href: '/patterns/header' },
    { name: 'Templates', href: '/templates/landing-page' },
    { name: 'Release Notes', href: '/news/changelog' },
    { name: 'Help', href: '/help/support' },
  ];

  return (
    // The scroll area has no padding on top, so this one keeps the focus ring of the first links inside it.
    <div className="flex flex-col gap-fluid-xs pt-1">
      <PHeading size="sm" tag="h3" className="sr-only">
        Recommended links
      </PHeading>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {recommendations.map(({ name, href }) => (
          <DocsLink
            key={href}
            href={href}
            className="flex items-center justify-between gap-4 py-4 ps-6 pe-4 rounded-lg bg-surface text-sm hover:bg-frosted-soft scroll-my-2 focus-visible:outline outline-focus outline-offset-2"
            onClick={onRecommendationClick}
          >
            {name}
            <span aria-hidden="true" className="grid place-items-center shrink-0 size-9 rounded-full bg-frosted">
              <PIcon name="arrow-up-right" size="sm" />
            </span>
          </DocsLink>
        ))}
      </div>
    </div>
  );
};
