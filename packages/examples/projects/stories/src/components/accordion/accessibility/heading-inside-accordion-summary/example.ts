import type { AccessibilityExample } from '@porsche-design-system/story-generator';

export const headingInsideAccordionSummaryA11yExample = {
  name: 'Heading element inside accordion summary',
  antiPattern: {
    kind: 'story',
    story: {
      generator: () => [
        {
          tag: 'p-accordion',
          children: [
            {
              tag: 'p-heading',
              properties: { slot: 'summary', tag: 'h2', size: 'sm' },
              children: ['Delivery options'],
            },
            {
              tag: 'p-text',
              children: ['Content about delivery.'],
            },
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
            {
              tag: 'p-text',
              children: ['Content about delivery.'],
            },
          ],
        },
      ],
    },
  },
} satisfies AccessibilityExample;
