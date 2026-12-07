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

type StoryNode = ReturnType<Story<HTMLTagOrComponent>['generator']>[number];

/** The text a story shows, element by element, in the order of its markup. */
const textsOf = (node: StoryNode | { comment: string }): string[] => {
  if (typeof node === 'string') {
    return node.trim() ? [node.trim()] : [];
  }
  return node && 'children' in node ? (node.children ?? []).flatMap(textsOf) : [];
};

/**
 * A story, live and with its code for every framework.
 *
 * In Markdown, the story's code for the framework being written, in its initial state and the light color scheme, as
 * one code block. Without `showCodeBlock`, where the Storefront shows the preview alone, the text the preview shows,
 * as a list of inline code under a sentence that says what it is: the previews of the styles label each element with
 * the style it applies, which is no complete code.
 *
 * @example
 * ```tsx
 * import { PHeading } from '@porsche-design-system/components-react';
 * …
 * ```
 *
 * @example
 * The preview applies these styles, element by element:
 *
 * - `border-radius: $radius-xs;`
 * - `border-radius: $radius-sm;`
 */
export const ComponentStory = defineMarkdownComponent<ComponentStoryProps>(
  'ComponentStory',
  ({ story, showCodeBlock = true }, { framework }) => {
    if (showCodeBlock) {
      return [{ type: 'code', lang: CODE_LANGUAGES[framework], value: getStoryMarkup(story)[framework] }];
    }
    const texts = story.generator(story.state).flatMap(textsOf);
    return texts.length === 0
      ? []
      : [
          {
            type: 'paragraph',
            children: [{ type: 'text', value: 'The preview applies these styles, element by element:' }],
          },
          {
            type: 'list',
            ordered: false,
            spread: false,
            children: texts.map((text) => ({
              type: 'listItem',
              spread: false,
              children: [{ type: 'paragraph', children: [{ type: 'inlineCode', value: text }] }],
            })),
          },
        ];
  }
);
