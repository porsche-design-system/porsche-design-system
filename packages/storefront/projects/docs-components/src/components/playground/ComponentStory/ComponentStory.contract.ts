import type { Framework } from '@porsche-design-system/shared/models';
import type { HTMLTagOrComponent, Story } from '@porsche-design-system/story-generator';
import type { BackgroundColor } from '../../examples/examples.contract';

export type ComponentStoryProps = {
  story: Story<HTMLTagOrComponent>;
  backgroundColor?: BackgroundColor;
  /** Shows the story's code next to its preview; the default. */
  showCodeBlock?: boolean;
};

/** The info string of the fence of a framework's code: the extension of its file, as the skills name them. */
export const CODE_LANGUAGES = {
  'vanilla-js': 'html',
  angular: 'ts',
  react: 'tsx',
  vue: 'vue',
} as const satisfies Record<Framework, string>;
