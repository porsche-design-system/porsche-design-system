'use client';

import type { Story } from '@porsche-design-system/story-generator';

export const carouselStoryFlexibleWidths: Story<'p-carousel'> = {
  state: {
    properties: {
      aria: { 'aria-label': 'Some carousel' },
      controlsLayout: 'rail',
      slidesPerPage: 'auto',
      trimSpace: true,
      pagination: true,
      rewind: true,
    },
  },
  generator: ({ properties } = {}) => [
    {
      tag: 'p-carousel',
      properties,
      children: [
        {
          tag: 'div',
          properties: { className: 'grid place-content-center w-[80px] h-[150px] bg-surface prose-text-sm' },
          children: ['80px'],
        },
        {
          tag: 'div',
          properties: { className: 'grid place-content-center w-[200px] h-[150px] bg-surface prose-text-sm' },
          children: ['200px'],
        },
        {
          tag: 'div',
          properties: { className: 'grid place-content-center w-[100px] h-[150px] bg-surface prose-text-sm' },
          children: ['100px'],
        },
        {
          tag: 'div',
          properties: { className: 'grid place-content-center w-[250px] h-[150px] bg-surface prose-text-sm' },
          children: ['250px'],
        },
        {
          tag: 'div',
          properties: { className: 'grid place-content-center w-[150px] h-[150px] bg-surface prose-text-sm' },
          children: ['150px'],
        },
        {
          tag: 'div',
          properties: { className: 'grid place-content-center w-[300px] h-[150px] bg-surface prose-text-sm' },
          children: ['300px'],
        },
      ],
    },
  ],
};
