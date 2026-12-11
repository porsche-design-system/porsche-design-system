import { PButton, PCarousel } from '@porsche-design-system/components-react';
import { useCallback, useState } from 'react';

export const CarouselExampleDynamicSlidesPage = () => {
  const [amountOfSlides, setAmountOfSlides] = useState(3);
  const onAddClick = useCallback(() => setAmountOfSlides((prev) => prev + 1), []);
  const onRemoveClick = useCallback(() => setAmountOfSlides((prev) => (prev === 0 ? 0 : prev - 1)), []);

  return (
    <>
      <PCarousel aria={{ 'aria-label': 'Some carousel' }} controlsLayout="rail" pagination={true} slidesPerPage={2}>
        {Array.from(Array(amountOfSlides)).map((_, i) => (
          <div className="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm" key={i}>
            Slide {i + 1}
          </div>
        ))}
      </PCarousel>

      <div className="flex gap-fluid-sm mt-fluid-sm">
        <PButton type="button" onClick={onAddClick} children="Add slide" />
        <PButton type="button" onClick={onRemoveClick} children="Remove last slide" />
      </div>
    </>
  );
};
