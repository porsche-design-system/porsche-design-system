'use client';

import type { Story } from '@porsche-design-system/story-generator';

export const carouselStoryIntl: Story<'p-carousel'> = {
  state: {
    properties: {
      aria: { 'aria-label': 'Some carousel' },
      controlsLayout: 'rail',
      pagination: true,
      intl: {
        slideLabel: 'Slide %s von %s',
        prev: 'Vorheriger Slide',
        next: 'Nächster Slide',
        first: 'Zum ersten Slide',
        last: 'Zum letzten Slide',
        slideX: 'Gehe zu Slide %s',
        pageX: 'Gehe zu Seite %s',
      },
    },
  },
  generator: ({ properties } = {}) => [
    {
      tag: 'p-carousel',
      properties,
      children: [
        {
          tag: 'div',
          properties: { className: 'grid place-content-center h-[150px] bg-surface prose-text-sm' },
          children: ['Slide 1'],
        },
        {
          tag: 'div',
          properties: { className: 'grid place-content-center h-[150px] bg-surface prose-text-sm' },
          children: ['Slide 2'],
        },
        {
          tag: 'div',
          properties: { className: 'grid place-content-center h-[150px] bg-surface prose-text-sm' },
          children: ['Slide 3'],
        },
      ],
    },
  ],
};
