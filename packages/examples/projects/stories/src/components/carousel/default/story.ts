'use client';

import type { ElementConfig, HTMLTagOrComponent, Story } from '@porsche-design-system/story-generator';

const imageClassName = 'absolute -z-1 inset-0 size-full object-cover';
const lightImage: ElementConfig<HTMLTagOrComponent> = {
  tag: 'img',
  properties: { className: imageClassName, src: 'assets/porsche-cayenne-light.jpg', alt: 'Porsche Cayenne' },
};
const darkImage: ElementConfig<HTMLTagOrComponent> = {
  tag: 'img',
  properties: { className: imageClassName, src: 'assets/porsche-cayenne-dark.jpg', alt: 'Porsche Cayenne' },
};
// follows the preference of the user, as a page does whose color scheme is `scheme-light-dark`
const lightDarkImage: ElementConfig<HTMLTagOrComponent> = {
  tag: 'picture',
  children: [
    {
      tag: 'source',
      properties: { media: '(prefers-color-scheme: dark)', srcSet: 'assets/porsche-cayenne-dark.jpg' },
    },
    lightImage,
  ],
};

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
  generator: ({ properties } = {}, { colorScheme } = {}) => [
    {
      tag: 'p-carousel',
      properties,
      children: [
        // image tiles: the image covers the slide, a gradient keeps the text above a dark image legible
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
              properties: {
                className: 'flex flex-col items-start gap-static-sm px-fluid-md pt-fluid-md pb-fluid-xl bg-fade-to-b',
              },
              children: [
                { tag: 'p-tag', properties: { compact: true }, children: ['Dark slide'] },
                { tag: 'p-heading', properties: { tag: 'h3', size: 'xl' }, children: ['911 Carrera S'] },
              ],
            },
          ],
        },
        // the sky of the light image is bright enough for the text without a gradient
        {
          tag: 'div',
          properties: { className: 'relative isolate h-[480px] overflow-clip scheme-light' },
          children: [
            {
              tag: 'img',
              properties: {
                className: 'absolute -z-1 inset-0 size-full object-cover',
                src: 'assets/porsche-cayenne-ice.jpg',
                alt: 'Porsche Cayenne on an ice field',
              },
            },
            {
              tag: 'div',
              properties: { className: 'flex flex-col items-start gap-static-sm p-fluid-md' },
              children: [
                { tag: 'p-tag', properties: { compact: true }, children: ['Light slide'] },
                { tag: 'p-heading', properties: { tag: 'h3', size: 'xl' }, children: ['Cayenne'] },
              ],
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
              properties: {
                className: 'flex flex-col items-start gap-static-sm px-fluid-md pt-fluid-md pb-fluid-xl bg-fade-to-b',
              },
              children: [
                { tag: 'p-tag', properties: { compact: true }, children: ['Dark slide'] },
                { tag: 'p-heading', properties: { tag: 'h3', size: 'xl' }, children: ['718 Boxster GTS'] },
              ],
            },
          ],
        },
        // A slide in the color scheme of the page, with the image that fits it: a page with a fixed color scheme needs
        // one image only, a page that follows the preference of the user lets `picture` choose.
        {
          tag: 'div',
          properties: { className: 'relative isolate h-[480px] overflow-clip' },
          children: [
            colorScheme === 'scheme-light' ? lightImage : colorScheme === 'scheme-dark' ? darkImage : lightDarkImage,
            {
              tag: 'div',
              properties: { className: 'flex flex-col items-start gap-static-sm p-fluid-md' },
              children: [
                { tag: 'p-tag', properties: { compact: true }, children: ['Color scheme of the page'] },
                { tag: 'p-heading', properties: { tag: 'h3', size: 'xl' }, children: ['Cayenne'] },
              ],
            },
          ],
        },
      ],
    },
  ],
};
