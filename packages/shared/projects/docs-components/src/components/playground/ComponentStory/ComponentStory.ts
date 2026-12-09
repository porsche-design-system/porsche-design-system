import { getStoryMarkup, type HTMLTagOrComponent, type Story } from '@porsche-design-system/story-generator';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { BackgroundColor } from '../../examples/types';
import { CODE_LANGUAGES } from './data';

export type ComponentStoryProps = {
  story: Story<HTMLTagOrComponent>;
  backgroundColor?: BackgroundColor;
  /** Shows the story's code next to its preview; the default. */
  showCodeBlock?: boolean;
};

/**
 * A story, live and with its code for every framework.
 *
 * In Markdown, the story's code for the framework being written, in its initial state and the light color scheme, as
 * one code block. Without `showCodeBlock`, where the Storefront shows the preview alone, nothing: a preview has no
 * counterpart in Markdown. `backgroundColor` only affects the Storefront.
 *
 * @example
 * ```tsx
 * import { PHeading } from '@porsche-design-system/components-react';
 * …
 * ```
 */
export const ComponentStory = defineMarkdownComponent<ComponentStoryProps>(
  'ComponentStory',
  ({ story, showCodeBlock = true }, { framework }) =>
    showCodeBlock ? [{ type: 'code', lang: CODE_LANGUAGES[framework], value: getStoryMarkup(story)[framework] }] : []
);
