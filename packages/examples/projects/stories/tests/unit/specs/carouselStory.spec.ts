import type { ColorScheme } from '@porsche-design-system/shared';
import { getStoryMarkup, type HTMLTagOrComponent, type Story } from '@porsche-design-system/story-generator';
import { describe, expect, it } from 'vitest';
import { carouselStory } from '../../../src/components/carousel/default/story';

const story = carouselStory as Story<HTMLTagOrComponent>;

/** The slide in the color scheme of the page shows the image that fits the page the story is generated for. */

describe('default story of the carousel', () => {
  it.each<[ColorScheme, string]>([
    ['scheme-light', 'light'],
    ['scheme-dark', 'dark'],
  ])('should render the one image of a page with the fixed color scheme %s', (colorScheme, image) => {
    const markup = getStoryMarkup(story, { colorScheme })['vanilla-js'];

    expect(markup).toContain(`src="assets/porsche-cayenne-${image}.jpg"`);
    expect(markup).not.toContain('<picture>');
    expect(markup).not.toContain('prefers-color-scheme');
  });

  it('should let picture choose the image on a page that follows the preference of the user', () => {
    const markup = getStoryMarkup(story, { colorScheme: 'scheme-light-dark' });

    expect(markup['vanilla-js']).toContain(
      '<source media="(prefers-color-scheme: dark)" srcset="assets/porsche-cayenne-dark.jpg" />'
    );
    expect(markup['vanilla-js']).toContain('src="assets/porsche-cayenne-light.jpg"');
    expect(markup.react).toContain(
      '<source media="(prefers-color-scheme: dark)" srcSet="assets/porsche-cayenne-dark.jpg" />'
    );
  });

  it('should let picture choose the image on a page whose color scheme is unknown', () => {
    const [carousel] = story.generator(story.state);

    expect(JSON.stringify(carousel)).toContain('"tag":"picture"');
  });
});
