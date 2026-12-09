'use client';

import { PButton } from '@porsche-design-system/components-react/ssr';
import type { BackgroundColor } from '@porsche-design-system/docs-components/examples/Example';
import type { FrameworkMarkup } from '@porsche-design-system/shared';
import type { PropsWithChildren } from 'react';
import { withBasePath } from '@/utils/getBasePath';
import { FrameworkCodePreview } from '../framework/FrameworkCodePreview';

export type { BackgroundColor };

type PlaygroundProps = {
  frameworkMarkup: FrameworkMarkup;
  onOpenInStackblitz: () => void;
  disableOpenInStackblitz?: boolean;
  backgroundColor?: BackgroundColor;
  fixedBackgroundColor?: string;
  showCodeBlock?: boolean;
};

/**
 * A live demo above its code, shared by `ConfiguratorPlayground`, `ComponentStory` and `ComponentExamplePlayground`.
 */
export const Playground = ({
  frameworkMarkup,
  onOpenInStackblitz,
  disableOpenInStackblitz = false,
  backgroundColor = 'base',
  fixedBackgroundColor,
  showCodeBlock = true,
  children,
}: PropsWithChildren<PlaygroundProps>) => (
  <div className="playground my-fluid-md border-thin border-contrast-lower rounded-3xl">
    <div
      className={`demo p-static-lg border-b-thin border-contrast-lower bg-${backgroundColor} rounded-t-3xl`}
      style={{ ...(fixedBackgroundColor && { backgroundColor: fixedBackgroundColor }) }}
    >
      {children}
    </div>
    {showCodeBlock && (
      <FrameworkCodePreview
        frameworkMarkup={frameworkMarkup}
        actions={
          !disableOpenInStackblitz && (
            <PButton
              className="w-fit"
              type="button"
              iconSource={withBasePath('/assets/icon-stackblitz.svg')}
              variant="secondary"
              compact={true}
              onClick={onOpenInStackblitz}
              aria={{ 'aria-description': 'Opens in a new tab' }}
            >
              Open in StackBlitz
            </PButton>
          )
        }
      />
    )}
  </div>
);
