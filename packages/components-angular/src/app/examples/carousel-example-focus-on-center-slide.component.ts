import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CarouselUpdateEventDetail, PorscheDesignSystemModule } from '@porsche-design-system/components-angular';

@Component({
  selector: 'page-carousel-example-focus-on-center-slide',
  template: `
    <p-carousel
      [ngStyle]="{ '--p-gradient-color-width': '25%' }"
      [aria]="{ 'aria-label': 'Some carousel' }"
      [controlsLayout]="'rail'"
      [pagination]="true"
      [slidesPerPage]="3"
      [focusOnCenterSlide]="true"
      [trimSpace]="false"
      [gradient]="true"
      (update)="onCarouselUpdate($event)"
      >
      @for (slide of slides; track slide; let i = $index) {
        <div
          class="grid place-content-center h-[150px] text-primary prose-text-sm motion-safe:transition-colors"
          [ngClass]="getSlideBackground(i)"
        >
          {{ slide }}
        </div>
      }
    </p-carousel>
    `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, PorscheDesignSystemModule],
})
export class CarouselExampleFocusOnCenterSlideComponent {
  slides: string[] = Array.from({ length: 6 }, (_, i) => `Slide ${i + 1}`);
  private activeSlideIndex = 0;

  onCarouselUpdate(event: CustomEvent<CarouselUpdateEventDetail>): void {
    this.activeSlideIndex = event.detail.activeIndex;
  }

  // the active slide has the strongest background, the slides next to it a weaker one
  getSlideBackground(index: number): string {
    if (index === this.activeSlideIndex) {
      return 'bg-frosted-strong';
    }
    if (index === this.activeSlideIndex - 1 || index === this.activeSlideIndex + 1) {
      return 'bg-frosted';
    }
    return 'bg-frosted-soft';
  }
}
