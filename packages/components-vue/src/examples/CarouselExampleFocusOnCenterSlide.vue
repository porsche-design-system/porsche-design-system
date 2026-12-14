<script setup lang="ts">
import type { CarouselUpdateEventDetail } from '@porsche-design-system/components-vue';
import { PCarousel } from '@porsche-design-system/components-vue';
import { ref } from 'vue';

const activeSlideIndex = ref(0);

// the active slide has the strongest background, the slides next to it a weaker one
const getSlideBackground = (index: number): string => {
  if (index === activeSlideIndex.value) {
    return 'bg-frosted-strong';
  }
  if (index === activeSlideIndex.value - 1 || index === activeSlideIndex.value + 1) {
    return 'bg-frosted';
  }
  return 'bg-frosted-soft';
};

const onCarouselUpdate = (event: CustomEvent<CarouselUpdateEventDetail>) => {
  activeSlideIndex.value = event.detail.activeIndex;
};
</script>

<template>
  <PCarousel
    :aria="{ 'aria-label': 'Some carousel' }"
    :controlsLayout="'rail'"
    :pagination="true"
    :slidesPerPage="3"
    :focusOnCenterSlide="true"
    :trimSpace="false"
    :gradient="true"
    @update="onCarouselUpdate"
    :style="{ '--p-gradient-color-width': '25%' }"
  >
    <div
      v-for="(_, i) in Array.from(Array(6))"
      :key="i"
      class="grid place-content-center h-[150px] text-primary prose-text-sm motion-safe:transition-colors"
      :class="getSlideBackground(i)"
    >
      Slide {{ i + 1 }}
    </div>
  </PCarousel>
</template>
