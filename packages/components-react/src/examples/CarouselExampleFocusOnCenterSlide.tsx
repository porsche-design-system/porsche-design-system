import { PCarousel } from '@porsche-design-system/components-react';
import { useState } from 'react';

export const CarouselExampleFocusOnCenterSlidePage = () => {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // the active slide has the strongest background, the slides next to it a weaker one
  const getSlideBackground = (index: number) => {
    if (index === activeSlideIndex) {
      return 'bg-frosted-strong';
    }
    if (index === activeSlideIndex - 1 || index === activeSlideIndex + 1) {
      return 'bg-frosted';
    }
    return 'bg-frosted-soft';
  };

  return (
    <PCarousel
      aria={{ 'aria-label': 'Some carousel' }}
      controlsLayout="rail"
      pagination={true}
      slidesPerPage={3}
      onUpdate={(e) => setActiveSlideIndex(e.detail.activeIndex)}
      focusOnCenterSlide
      trimSpace={false}
      gradient={true}
      // @ts-expect-error: ignore unknown property (TS2353)
      style={{ '--p-gradient-color-width': '25%' }}
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          className={`grid place-content-center h-[150px] text-primary prose-text-sm motion-safe:transition-colors ${getSlideBackground(i)}`}
          key={i}
        >
          Slide {i + 1}
        </div>
      ))}
    </PCarousel>
  );
};
