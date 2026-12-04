import type { Framework } from '@porsche-design-system/shared/models';
import { getStoryMarkup, type HTMLTagOrComponent, type Story } from '@porsche-design-system/story-generator';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { BackgroundColor } from '../../examples/types';

export type ComponentStoryProps = {
  story: Story<HTMLTagOrComponent>;
  backgroundColor?: BackgroundColor;
  /** Shows the story's code next to its preview; the default. */
  showCodeBlock?: boolean;
};

/** The info string of the fence of a framework's code: the extension of its file, as the skills name them. */
const CODE_LANGUAGES = {
  'vanilla-js': 'html',
  angular: 'ts',
  react: 'tsx',
  vue: 'vue',
} as const satisfies Record<Framework, string>;

/**
 * A story, live and with its code for every framework.
 *
 * In Markdown, the story's code for the framework being written, in its initial state and the light color scheme, as
 * one code block; nothing without `showCodeBlock`, since a preview has no Markdown.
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
