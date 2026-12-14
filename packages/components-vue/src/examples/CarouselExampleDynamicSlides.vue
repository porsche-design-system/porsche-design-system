<script setup lang="ts">
import { PButton, PCarousel } from '@porsche-design-system/components-vue';
import { ref } from 'vue';

const amountOfSlides = ref(3);

const onAddClick = (): void => {
  amountOfSlides.value = amountOfSlides.value + 1;
};
const onRemoveClick = (): void => {
  amountOfSlides.value = amountOfSlides.value === 0 ? 0 : amountOfSlides.value - 1;
};
</script>

<template>
  <PCarousel :aria="{ 'aria-label': 'Some carousel' }" :controlsLayout="'rail'" :pagination="true" :slidesPerPage="2">
    <div
      v-for="(_, i) in Array.from(Array(amountOfSlides))"
      :key="i"
      class="grid place-content-center h-[150px] bg-surface text-primary prose-text-sm"
    >
      Slide {{ i + 1 }}
    </div>
  </PCarousel>

  <div class="flex gap-fluid-sm mt-fluid-sm">
    <PButton type="button" @click="onAddClick">Add slide</PButton>
    <PButton type="button" @click="onRemoveClick">Remove last slide</PButton>
  </div>
</template>
