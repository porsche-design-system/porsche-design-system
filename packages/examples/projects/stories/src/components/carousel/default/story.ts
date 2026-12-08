'use client';

import type { Story } from '@porsche-design-system/story-generator';

export const carouselStory: Story<'p-carousel'> = {
  state: {
    properties: {
      aria: { 'aria-label': 'Some carousel' },
      width: 'wide', // the largest slides within the preview, whose width is far below the one of the viewport
      controlsBackground: 'frosted',
      rail: true,
      sticky: true,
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
        // an image tile: the image covers the slide, a gradient keeps the text above it legible
        {
          tag: 'div',
          properties: { className: 'relative isolate h-[480px] overflow-clip scheme-dark' },
          children: [
            {
              tag: 'img',
              properties: {
                className: 'absolute -z-1 inset-0 size-full object-cover',
                src: 'assets/porsche-992-carrera-s.jpg',
                alt: 'Porsche 911 Carrera S in a driveway',
              },
            },
            {
              tag: 'div',
              properties: { className: 'px-fluid-md pt-fluid-md pb-fluid-xl bg-fade-to-b' },
              children: [
                { tag: 'p-heading', properties: { tag: 'h3', size: 'xl' }, children: ['911 Carrera S'] },
                { tag: 'p-text', children: ['Dark slide'] },
              ],
            },
          ],
        },
        // a tile on a surface: the text above the image
        {
          tag: 'div',
          properties: { className: 'flex flex-col h-[480px] overflow-clip bg-surface scheme-light' },
          children: [
            {
              tag: 'div',
              properties: { className: 'p-fluid-md' },
              children: [
                { tag: 'p-heading', properties: { tag: 'h3', size: 'xl' }, children: ['911 GT2 RS'] },
                { tag: 'p-text', children: ['Light slide'] },
              ],
            },
            {
              tag: 'img',
              properties: {
                className: 'flex-1 min-h-0 w-full object-cover',
                src: 'assets/porsche-911-gt2-rs.jpg',
                alt: 'Porsche 911 GT2 RS in front of a hangar',
              },
            },
          ],
        },
        {
          tag: 'div',
          properties: { className: 'relative isolate h-[480px] overflow-clip scheme-dark' },
          children: [
            {
              tag: 'img',
              properties: {
                className: 'absolute -z-1 inset-0 size-full object-cover',
                src: 'assets/porsche-718-gts.jpg',
                alt: 'Porsche 718 Boxster GTS on a cliff by the sea',
              },
            },
            {
              tag: 'div',
              properties: { className: 'px-fluid-md pt-fluid-md pb-fluid-xl bg-fade-to-b' },
              children: [
                { tag: 'p-heading', properties: { tag: 'h3', size: 'xl' }, children: ['718 Boxster GTS'] },
                { tag: 'p-text', children: ['Dark slide'] },
              ],
            },
          ],
        },
      ],
    },
  ],
};
