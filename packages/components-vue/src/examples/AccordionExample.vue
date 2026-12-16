<script setup lang="ts">
import { type AccordionUpdateEventDetail, PAccordion, PText } from '@porsche-design-system/components-vue';
import { ref } from 'vue';

const isOpen1 = ref(false);
const isOpen2 = ref(false);

const onUpdate1 = (e: CustomEvent<AccordionUpdateEventDetail>): void => {
  isOpen1.value = e.detail.open;
};
const onUpdate2 = (e: CustomEvent<AccordionUpdateEventDetail>): void => {
  isOpen2.value = e.detail.open;
};

const summary = 'Some summary';
const content =
  'Some details. Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod tempor invidunt ut labore et ' +
  'dolore magna aliquyam erat, sed diam voluptua. At vero eos et accusam et justo duo dolores et ea rebum.';
</script>

<template>
  <PAccordion :open="isOpen1" @update="onUpdate1">
    <PText slot="summary" tag="span" size="sm" weight="semibold">{{ summary }}</PText>
    <PText>{{ content }}</PText>
  </PAccordion>
  <PAccordion :open="isOpen2" @update="onUpdate2">
    <PText slot="summary" tag="span" size="sm" weight="semibold">{{ summary }}</PText>
    <PText>{{ content }}</PText>
  </PAccordion>
</template>
