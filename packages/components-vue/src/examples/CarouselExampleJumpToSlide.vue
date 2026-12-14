<script setup lang="ts">
import { type CarouselUpdateEventDetail, PButton, PCarousel } from '@porsche-design-system/components-vue';
import { ref } from 'vue';

const activeSlideIndex = ref(1);

const onUpdate = (e: CustomEvent<CarouselUpdateEventDetail>): void => {
  activeSlideIndex.value = e.detail.activeIndex;
};
const onButtonClick = (e: MouseEvent): void => {
  activeSlideIndex.value = parseInt((e.target as HTMLButtonElement).innerText) - 1;
};
</script>

<template>
  <PCarousel
    :aria="{ 'aria-label': 'Some carousel' }"
    :controlsLayout="'rail'"
    :pagination="true"
    :activeSlideIndex="activeSlideIndex"
    @update="onUpdate"
  >
    <div class="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 1</div>
    <div class="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 2</div>
    <div class="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm">Slide 3</div>
  </PCarousel>

  <div class="flex gap-fluid-sm mt-fluid-sm">
    <PButton
      v-for="(_, i) in Array.from(Array(3))"
      :key="i"
      type="button"
      @click="onButtonClick"
      :disabled="activeSlideIndex === i"
    >
      {{ i + 1 }}
    </PButton>
  </div>
</template>
