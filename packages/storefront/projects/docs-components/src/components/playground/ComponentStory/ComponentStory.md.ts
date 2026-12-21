import { getStoryMarkup } from '@porsche-design-system/story-generator';
import { defineMarkdownComponent } from '../../../renderer/define';
import { CODE_LANGUAGES, type ComponentStoryProps } from './ComponentStory.contract';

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
