import { PHeading, PText } from '@porsche-design-system/components-react/ssr';
import Image from 'next/image';
import { DocsLink } from '@/components/common/DocsLink';
import type { DocsHref } from '@/links';

type SearchRecommendationsProps = {
  onRecommendationClick: () => void;
};

export const SearchRecommendations = ({ onRecommendationClick }: SearchRecommendationsProps) => {
  const recommendations: { name: string; imageSrc: string; href: DocsHref }[] = [
    {
      name: 'Start Coding',
      imageSrc: 'assets/code.png',
      href: '/developing/introduction#start-coding',
    },
    { name: 'Start Designing', imageSrc: 'assets/design.png', href: '/designing/introduction#start-designing' },
    { name: 'Components', imageSrc: 'assets/components.png', href: '/components/introduction' },
    { name: 'Tokens', imageSrc: 'assets/styles-tokens.png', href: '/tokens/introduction' },
    { name: 'Stylesheets', imageSrc: 'assets/assets.png', href: '/stylesheets/introduction' },
    { name: 'Templates', imageSrc: 'assets/templates.png', href: '/templates/landing-page' },
    { name: 'Release Notes', imageSrc: 'assets/release-notes.png', href: '/news/changelog' },
    { name: 'Help', imageSrc: 'assets/feedback.png', href: '/help/support' },
  ];

  return (
    <div className="flex flex-col gap-fluid-xs">
      <PHeading size="sm" tag="h3">
        Recommended links
      </PHeading>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {recommendations.map(({ name, href }, index) => (
          <DocsLink
            key={index}
            href={href}
            className="py-4 px-6 bg-surface rounded-md flex items-center gap-4 data-active:inset-ring data-active:inset-ring-contrast-high forced-colors:data-active:outline-2 scroll-my-2"
            onClick={onRecommendationClick}
          >
            {/*<div className="relative w-18 h-18">*/}
            {/*<Image*/}
            {/*  src={imageSrc}*/}
            {/*  layout="fill"*/}
            {/*  objectFit="contain"*/}
            {/*  alt={`${name} Image`}*/}
            {/*  className="transition-transform duration-300 ease-in-out"*/}
            {/*/>*/}
            {/*</div>*/}
            <PText size="md">{name}</PText>
          </DocsLink>
        ))}
      </div>
    </div>
  );
};
