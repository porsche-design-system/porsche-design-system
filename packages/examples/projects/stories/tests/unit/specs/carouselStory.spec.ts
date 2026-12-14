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

    expect(markup).toContain(`src="assets/porsche-911-gt3-tribute-rear-${image}.webp"`);
    expect(markup).not.toContain('<picture>');
    expect(markup).not.toContain('prefers-color-scheme');
  });

  it('should let picture choose the image on a page that follows the preference of the user', () => {
    const markup = getStoryMarkup(story, { colorScheme: 'scheme-light-dark' });

    expect(markup['vanilla-js']).toContain(
      '<source media="(prefers-color-scheme: dark)" srcset="assets/porsche-911-gt3-tribute-rear-dark.webp" />'
    );
    expect(markup['vanilla-js']).toContain('src="assets/porsche-911-gt3-tribute-rear-light.webp"');
    // describes either image, since the browser chooses between them
    expect(markup['vanilla-js']).toContain('alt="Rear of a Porsche 911 GT3"');
    expect(markup['vanilla-js']).not.toContain('Gloved hands fitting a part');
    expect(markup.react).toContain(
      '<source media="(prefers-color-scheme: dark)" srcSet="assets/porsche-911-gt3-tribute-rear-dark.webp" />'
    );
  });

  it('should let picture choose the image on a page whose color scheme is unknown', () => {
    const [carousel] = story.generator(story.state);

    expect(JSON.stringify(carousel)).toContain('"tag":"picture"');
  });
});
