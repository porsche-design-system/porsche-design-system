import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CarouselUpdateEventDetail, PorscheDesignSystemModule } from '@porsche-design-system/components-angular';

@Component({
  selector: 'page-carousel-example-jump-to-slide',
  template: `
    <p-carousel
      [aria]="{ 'aria-label': 'Some carousel' }"
      [controlsLayout]="'rail'"
      [pagination]="true"
      [activeSlideIndex]="activeSlideIndex"
      (update)="onUpdate($event)"
    >
      <div class="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 1</div>
      <div class="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 2</div>
      <div class="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 3</div>
    </p-carousel>

    <div class="flex gap-fluid-sm mt-fluid-sm">
    @for (_ of [].constructor(3); track _; let i = $index) {
      <p-button
        type="button"
        (click)="onButtonClick($event)"
        [disabled]="activeSlideIndex === i"
        >
        {{ i + 1 }}
      </p-button>
    }
    </div>
    `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [PorscheDesignSystemModule],
})
export class CarouselExampleJumpToSlideComponent {
  activeSlideIndex = 1;

  onUpdate(e: CustomEvent<CarouselUpdateEventDetail>) {
    this.activeSlideIndex = e.detail.activeIndex;
  }
  onButtonClick(e: MouseEvent) {
    this.activeSlideIndex = parseInt((e.target as HTMLButtonElement).innerText) - 1;
  }
}
