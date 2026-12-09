'use client';

import type { ComponentStory as ComponentStoryContract } from '@porsche-design-system/docs-components/playground/ComponentStory';
import { getFrameworkProject, openInStackblitz } from '@porsche-design-system/stackblitz';
import { getStoryMarkup } from '@porsche-design-system/story-generator';
import { StoryPreview } from '@porsche-design-system/story-generator/react';
import React, { useMemo, useState } from 'react';
import { useStorefrontColorScheme } from '@/hooks/useStorefrontColorScheme';
import { useStorefrontFramework } from '@/hooks/useStorefrontFramework';
import type { ReactComponentOf } from '@/models/docsComponents';
import { withBasePath } from '@/utils/getBasePath';
import { Playground } from '../Playground';

export const ComponentStory: ReactComponentOf<typeof ComponentStoryContract> = ({
  story,
  backgroundColor,
  showCodeBlock = true,
}) => {
  const { storefrontColorScheme } = useStorefrontColorScheme();
  const { framework } = useStorefrontFramework();
  // State needs to be updated for controlled components
  const [exampleState, setExampleState] = useState(story.state ?? {});

  // The code shows the story's initial state, so it doesn't follow the preview's state
  const exampleMarkup = useMemo(
    () => getStoryMarkup(story, { colorScheme: storefrontColorScheme }),
    [story, storefrontColorScheme]
  );

  const onOpenInStackblitz = () => {
    const markup = getStoryMarkup(story, {
      state: exampleState,
      colorScheme: storefrontColorScheme,
      output: 'project',
    });
    openInStackblitz(getFrameworkProject(framework, markup[framework], storefrontColorScheme));
  };

  return (
    <Playground
      frameworkMarkup={exampleMarkup}
      backgroundColor={backgroundColor}
      onOpenInStackblitz={onOpenInStackblitz}
      showCodeBlock={showCodeBlock}
    >
      <StoryPreview
        story={story}
        state={exampleState}
        onStateChange={setExampleState}
        baseUrl={withBasePath('/')}
        colorScheme={storefrontColorScheme}
      />
    </Playground>
  );
};
