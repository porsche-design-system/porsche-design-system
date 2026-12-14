import * as components from '@porsche-design-system/components-react/ssr';
import { INTERNAL_TAG_NAMES, TAG_NAMES } from '@porsche-design-system/shared';
import { pascalCase } from 'change-case';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { HTMLTagOrComponent, Story } from '../../../src';
import { StoryPreview } from '../../../src/react';

const story: Story<HTMLTagOrComponent> = {
  state: { properties: { open: false } },
  generator: ({ properties } = {}) => [
    { tag: 'p-button', properties: { type: 'button' }, children: ['Open'] },
    {
      tag: 'div',
      properties: { className: 'wrapper' },
      children: [{ tag: 'p-modal', properties }, (properties as { open?: boolean })?.open ? 'is open' : 'is closed'],
    },
  ],
};

const render = (children: ReactNode): string =>
  renderToStaticMarkup(createElement(components.PorscheDesignSystemProvider, null, children));

describe('StoryPreview', () => {
  it.each(TAG_NAMES.filter((tag) => !INTERNAL_TAG_NAMES.includes(tag)))(
    'should find the React component for %s',
    (tag) => {
      expect(components).toHaveProperty(pascalCase(tag));
    }
  );

  it('should render a story with its own state', () => {
    const markup = render(createElement(StoryPreview, { story }));

    expect(markup).toContain('<p-button');
    expect(markup).toContain('<div class="wrapper"><p-modal');
    expect(markup).toContain('is closed</div>');
  });

  it('should render a story in the given state', () => {
    const markup = render(
      createElement(StoryPreview, { story, state: { properties: { open: true } }, onStateChange: () => {} })
    );

    expect(markup).toContain('is open</div>');
  });

  it('should render a story for the given color scheme, and for an unknown page without it', () => {
    const colorSchemeStory: Story<HTMLTagOrComponent> = {
      generator: (_, { colorScheme } = {}) => [{ tag: 'p', children: [`Story for ${colorScheme}`] }],
    };

    expect(render(createElement(StoryPreview, { story: colorSchemeStory, colorScheme: 'scheme-dark' }))).toBe(
      '<p>Story for scheme-dark</p>'
    );
    expect(render(createElement(StoryPreview, { story: colorSchemeStory }))).toBe('<p>Story for undefined</p>');
  });

  const imageStory: Story<HTMLTagOrComponent> = {
    generator: () => [
      {
        tag: 'img',
        properties: {
          src: 'assets/lights.jpg',
          srcSet: 'assets/lights.jpg 1x, assets/lights@2x.jpg 2x',
          alt: 'Example from assets/lights.jpg',
        },
      },
    ],
  };

  it('should render an image as the story writes it, which React preloads', () => {
    expect(render(createElement(StoryPreview, { story: imageStory }))).toBe(
      '<link rel="preload" as="image" imageSrcSet="assets/lights.jpg 1x, assets/lights@2x.jpg 2x"/>' +
        '<img src="assets/lights.jpg" srcSet="assets/lights.jpg 1x, assets/lights@2x.jpg 2x" alt="Example from assets/lights.jpg"/>'
    );
  });

  it('should resolve the relative URLs of a story against baseUrl, each candidate of a srcSet and the preload included', () => {
    expect(render(createElement(StoryPreview, { story: imageStory, baseUrl: '/pr-4777/' }))).toBe(
      '<link rel="preload" as="image" imageSrcSet="/pr-4777/assets/lights.jpg 1x, /pr-4777/assets/lights@2x.jpg 2x"/>' +
        '<img src="/pr-4777/assets/lights.jpg" srcSet="/pr-4777/assets/lights.jpg 1x, /pr-4777/assets/lights@2x.jpg 2x" alt="Example from assets/lights.jpg"/>'
    );
  });

  it('should leave URLs that are not relative as they are, also in nested elements', () => {
    const linkStory: Story<HTMLTagOrComponent> = {
      generator: () => [
        {
          tag: 'nav',
          children: [
            { tag: 'a', properties: { href: 'https://porsche.com' }, children: ['Absolute'] },
            { tag: 'a', properties: { href: '/components/button' }, children: ['From the root'] },
            { tag: 'a', properties: { href: '#top' }, children: ['Anchor'] },
            { tag: 'a', properties: { href: 'assets/download.pdf' }, children: ['Relative'] },
          ],
        },
      ],
    };

    expect(render(createElement(StoryPreview, { story: linkStory, baseUrl: '/' }))).toBe(
      '<nav><a href="https://porsche.com">Absolute</a><a href="/components/button">From the root</a>' +
        '<a href="#top">Anchor</a><a href="/assets/download.pdf">Relative</a></nav>'
    );
  });
});
