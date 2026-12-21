import type { FrameworkExampleModule, StoryExampleModule } from '@porsche-design-system/examples/module';
import type { HTMLTagOrComponent } from '@porsche-design-system/story-generator';
import type { ReactProps } from '../../../react';
import { ComponentExamplePlayground } from '../ComponentExamplePlayground';
import type { ConfiguratorProps } from './Configurator.contract';
import { ConfiguratorPlayground } from './ConfiguratorPlayground';

/** The example module with its stories or preview, where the contract only needs its data. */
type ConfiguratorReactProps = { example: StoryExampleModule | FrameworkExampleModule; disableDemo?: boolean };

/** A server component, which hands the client the stories of this one example. */
export const Configurator = ({ example, disableDemo }: ReactProps<ConfiguratorProps, ConfiguratorReactProps>) => {
  switch (example.kind) {
    case 'story': {
      const { story, slotStories, controlledStory, controlledSlotStories } = example;
      return (
        <ConfiguratorPlayground
          tagName={example.components[0] as HTMLTagOrComponent}
          story={story}
          slotStories={slotStories}
          controlledStory={controlledStory}
          controlledSlotStories={controlledSlotStories}
        />
      );
    }
    case 'framework': {
      const { Preview } = example;
      return <ComponentExamplePlayground code={example.code}>{!disableDemo && <Preview />}</ComponentExamplePlayground>;
    }
    default:
      throw new Error(`[storefront] "${(example as { id: string }).id}" is no default story or framework example`);
  }
};
