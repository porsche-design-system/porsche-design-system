import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PorscheDesignSystemModule } from '@porsche-design-system/components-angular';

@Component({
  selector: 'page-carousel-example-dynamic-slides',
  template: `
    <p-carousel
      [aria]="{ 'aria-label': 'Some carousel' }"
      [controlsLayout]="'rail'"
      [pagination]="true"
      [slidesPerPage]="2"
    >
      @for (_ of [].constructor(amountOfSlides); track _; let i = $index) {
        <div class="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide {{ i + 1 }}</div>
      }
    </p-carousel>
    <div class="flex gap-fluid-sm mt-fluid-sm">
      <p-button type="button" (click)="amountOfSlides = amountOfSlides + 1">Add slide</p-button>
      <p-button type="button" (click)="amountOfSlides = amountOfSlides === 0 ? 0 : amountOfSlides - 1">
        Remove last slide
      </p-button>
    </div>
    `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [PorscheDesignSystemModule],
})
export class CarouselExampleDynamicSlidesComponent {
  amountOfSlides = 3;
}
