'use client';

import type { Story } from '@porsche-design-system/story-generator';

export const carouselStoryControlsBar: Story<'p-carousel'> = {
  state: {
    properties: {
      controlsLayout: 'bar',
      controlsBackground: 'frosted',
      sticky: true,
      pagination: true,
      rewind: true,
      aria: { 'aria-label': 'Some carousel' },
    },
  },
  generator: ({ properties } = {}) => [
    {
      tag: 'p-carousel',
      properties,
      children: [
        {
          tag: 'div',
          properties: {
            className: 'grid place-content-center h-[480px] bg-surface text-primary prose-text-sm scheme-dark',
          },
          children: ['Dark slide'],
        },
        {
          tag: 'div',
          properties: {
            className: 'grid place-content-center h-[480px] bg-surface text-primary prose-text-sm scheme-light',
          },
          children: ['Light slide'],
        },
        {
          tag: 'div',
          properties: { className: 'grid place-content-center h-[480px] bg-surface text-primary prose-text-sm' },
          children: ['Slide in the color scheme of the page'],
        },
      ],
    },
  ],
};
