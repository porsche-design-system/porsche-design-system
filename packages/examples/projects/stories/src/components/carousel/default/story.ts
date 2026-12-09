'use client';

import type { ElementConfig, HTMLTagOrComponent, Story } from '@porsche-design-system/story-generator';

const imageClassName = 'absolute -z-1 inset-0 size-full object-cover';
const lightImage: ElementConfig<HTMLTagOrComponent> = {
  tag: 'img',
  properties: {
    className: imageClassName,
    src: 'assets/porsche-911-gt3-tribute-rear-light.webp',
    alt: 'Gloved hands fitting a part to the rear of a white Porsche 911 GT3',
  },
};
const darkImage: ElementConfig<HTMLTagOrComponent> = {
  tag: 'img',
  properties: {
    className: imageClassName,
    src: 'assets/porsche-911-gt3-tribute-rear-dark.webp',
    alt: 'Rear wing and light strip of a Porsche 911 GT3 in the dark',
  },
};
// follows the preference of the user, as a page does whose color scheme is `scheme-light-dark`
const lightDarkImage: ElementConfig<HTMLTagOrComponent> = {
  tag: 'picture',
  children: [
    {
      tag: 'source',
      properties: { media: '(prefers-color-scheme: dark)', srcSet: 'assets/porsche-911-gt3-tribute-rear-dark.webp' },
    },
    lightImage,
  ],
};

export const carouselStory: Story<'p-carousel'> = {
  state: {
    properties: {
      aria: { 'aria-label': 'Some carousel' },
      width: 'wide', // the largest slides within the preview, whose width is far below the one of the viewport
      controlsLayout: 'rail',
      controlsBackground: 'frosted',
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
                src: 'assets/porsche-911-gt3-tribute-paint.webp',
                alt: 'Painter working on the blue and red livery of a body part',
              },
            },
            {
              tag: 'div',
              properties: {
                className: 'flex flex-col items-start gap-static-sm px-fluid-md pt-fluid-md pb-fluid-xl bg-fade-to-b',
              },
              children: [
                { tag: 'p-tag', properties: { compact: true }, children: ['Dark slide'] },
                { tag: 'p-heading', properties: { tag: 'h2', size: 'xl' }, children: ['Livery'] },
              ],
            },
          ],
        },
        // the wall of the light image is bright enough for the text without a gradient
        {
          tag: 'div',
          properties: { className: 'relative isolate h-[480px] overflow-clip scheme-light' },
          children: [
            {
              tag: 'img',
              properties: {
                className: 'absolute -z-1 inset-0 size-full object-cover',
                src: 'assets/porsche-911-gt3-tribute-front.webp',
                alt: 'Porsche 911 GT3 with a white, blue and red livery in a studio',
              },
            },
            {
              tag: 'div',
              properties: { className: 'flex flex-col items-start gap-static-sm p-fluid-md' },
              children: [
                { tag: 'p-tag', properties: { compact: true }, children: ['Light slide'] },
                { tag: 'p-heading', properties: { tag: 'h2', size: 'xl' }, children: ['911 GT3'] },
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
                src: 'assets/porsche-911-gt3-tribute-crest.webp',
                alt: 'Gloved hands placing the Porsche crest on the bonnet',
              },
            },
            {
              tag: 'div',
              properties: {
                className: 'flex flex-col items-start gap-static-sm px-fluid-md pt-fluid-md pb-fluid-xl bg-fade-to-b',
              },
              children: [
                { tag: 'p-tag', properties: { compact: true }, children: ['Dark slide'] },
                { tag: 'p-heading', properties: { tag: 'h2', size: 'xl' }, children: ['Crest'] },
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
                { tag: 'p-heading', properties: { tag: 'h2', size: 'xl' }, children: ['Rear'] },
              ],
            },
          ],
        },
      ],
    },
  ],
};
