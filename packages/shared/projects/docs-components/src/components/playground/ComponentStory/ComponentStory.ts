import type { HTMLTagOrComponent, Story } from '@porsche-design-system/story-generator';
import { declareMarkdownComponent } from '../../../renderer/define';
import type { BackgroundColor } from '../../examples/types';

export type ComponentStoryProps = {
  story: Story<HTMLTagOrComponent>;
  backgroundColor?: BackgroundColor;
  /** Shows the story's code next to its preview; the default. */
  showCodeBlock?: boolean;
};

/** A story, live and with its code for every framework. */
export const ComponentStory = declareMarkdownComponent<ComponentStoryProps>('ComponentStory');
