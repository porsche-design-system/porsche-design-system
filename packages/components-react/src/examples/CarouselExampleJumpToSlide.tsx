import { type CarouselUpdateEventDetail, PButton, PCarousel } from '@porsche-design-system/components-react';
import { type MouseEvent, useCallback, useState } from 'react';

export const CarouselExampleJumpToSlidePage = () => {
  const [activeSlideIndex, setActiveSlideIndex] = useState(1);
  const onUpdate = useCallback(
    (e: CustomEvent<CarouselUpdateEventDetail>) => setActiveSlideIndex(e.detail.activeIndex),
    []
  );
  const onButtonClick = useCallback(
    (e: MouseEvent<HTMLButtonElement> & { target: HTMLButtonElement }) =>
      setActiveSlideIndex(parseInt(e.target.innerText) - 1),
    []
  );

  return (
    <>
      <PCarousel
        aria={{ 'aria-label': 'Some carousel' }}
        controlsLayout="rail"
        pagination={true}
        activeSlideIndex={activeSlideIndex}
        onUpdate={onUpdate}
      >
        <div className="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 1</div>
        <div className="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 2</div>
        <div className="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 3</div>
      </PCarousel>

      <div className="flex gap-fluid-sm mt-fluid-sm">
        {Array.from(Array(3)).map((_, i) => (
          <PButton key={i} type="button" onClick={onButtonClick} disabled={activeSlideIndex === i}>
            {i + 1}
          </PButton>
        ))}
      </div>
    </>
  );
};
