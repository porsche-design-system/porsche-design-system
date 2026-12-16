import type { AccessibilityExample } from '@porsche-design-system/story-generator';

export const skippedHeadingLevelA11yExample = {
  name: 'Skipped heading level above accordion group',
  antiPattern: {
    kind: 'story',
    story: {
      generator: () => [
        {
          tag: 'p-heading',
          properties: { tag: 'h1' },
          children: ['Configure your Porsche'],
        },
        {
          tag: 'p-heading',
          properties: { tag: 'h4', size: 'md' },
          children: ['Shipping'],
        },
        {
          tag: 'p-accordion',
          children: [
            {
              tag: 'p-text',
              properties: { slot: 'summary', tag: 'span', size: 'sm', weight: 'semibold' },
              children: ['Delivery options'],
            },
            '...',
          ],
        },
      ],
    },
  },
  recommended: {
    kind: 'story',
    story: {
      generator: () => [
        {
          tag: 'p-heading',
          properties: { tag: 'h1' },
          children: ['Configure your Porsche'],
        },
        {
          tag: 'p-heading',
          properties: { tag: 'h2', size: 'md' },
          children: ['Shipping'],
        },
        {
          tag: 'p-accordion',
          children: [
            {
              tag: 'p-text',
              properties: { slot: 'summary', tag: 'span', size: 'sm', weight: 'semibold' },
              children: ['Delivery options'],
            },
            '...',
          ],
        },
      ],
    },
  },
} satisfies AccessibilityExample;
