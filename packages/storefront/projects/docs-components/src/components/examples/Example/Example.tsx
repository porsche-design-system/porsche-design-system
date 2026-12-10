import type { ExampleModule } from '@porsche-design-system/examples/module';
import { Fragment, type ReactNode } from 'react';
import { getExampleMediaPath, getExampleUrl, toDeployedExample } from '@/utils/examples';
import { getBasePath } from '@/utils/getBasePath';
import type { ReactProps } from '../../../react';
import { P } from '../../elements/Typography';
import { ComponentExamplePlayground } from '../../playground/ComponentExamplePlayground';
import { ComponentStory } from '../../playground/ComponentStory/ComponentStory';
import type { BackgroundColor } from '../../playground/Playground';
import { WebsiteViewer } from '../WebsiteViewer/WebsiteViewer';
import type { ExampleProps } from './Example.contract';

/**
 * The blocks of an example as MDX renders blocks of a page, a line break between each, so the markup stays that of the
 * MDX the component replaced.
 */
const Blocks = ({ blocks }: { blocks: ReactNode[] }) =>
  blocks.filter(Boolean).map((block, index) => (
    <Fragment key={index}>
      {index > 0 && '\n'}
      {block}
    </Fragment>
  ));

/** The example module with its stories or preview, where the contract only needs its data. */
type ExampleReactProps = { example: ExampleModule; backgroundColor?: BackgroundColor };

/**
 * A server component: the page imports the examples it shows, so it loads their stories and previews only, and this
 * hands a client component the one example it renders.
 */
export const Example = ({ example, backgroundColor }: ReactProps<ExampleProps, ExampleReactProps>) => {
  switch (example.kind) {
    case 'story': {
      const { Description, story } = example;
      return (
        <Blocks
          blocks={[Description && <Description />, <ComponentStory story={story} backgroundColor={backgroundColor} />]}
        />
      );
    }
    case 'framework': {
      const { Description, Preview } = example;
      return (
        <Blocks
          blocks={[
            Description && <Description />,
            <ComponentExamplePlayground code={example.code} backgroundColor={backgroundColor}>
              <Preview />
            </ComponentExamplePlayground>,
          ]}
        />
      );
    }
    case 'pattern':
    case 'template': {
      const basePath = getBasePath();
      const page = toDeployedExample(example, basePath);
      return (
        <Blocks
          blocks={[
            // Description and viewer were one block of the page before, so no line break between them.
            <>
              <P>{page.description}</P>
              <WebsiteViewer
                example={page}
                src={getExampleUrl(page, basePath)}
                mediaPath={getExampleMediaPath(basePath)}
              />
            </>,
          ]}
        />
      );
    }
    default:
      throw new Error(
        `[storefront] "${example.id}" is an accessibility example; render it with <A11yIntegrationExamples>`
      );
  }
};
