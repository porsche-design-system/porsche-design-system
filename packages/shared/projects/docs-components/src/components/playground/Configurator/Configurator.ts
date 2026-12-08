import type { RootContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import type { DocsCodeExample } from '../../examples/types';
import { CODE_LANGUAGES } from '../ComponentStory/data';

export type ConfiguratorProps = {
  /** The component's default example: `import buttonDefault from '@porsche-design-system/examples/components/button/default'`. */
  example: DocsCodeExample;
  /** Shows a framework example's code without its preview. */
  disableDemo?: boolean;
};

/** The API of the component a default example belongs to: `components/button/default` → `/components/button/api`. */
const apiRoute = (id: string): string | undefined => {
  const component = /^components\/([a-z-]+)\/default$/.exec(id)?.[1];
  return component && `/components/${component}/api`;
};

/**
 * The playground of a component's default example: the configurator with its controls for a story, or the code and
 * preview of a framework example, for a component without a declarative default (e.g. `p-toast`).
 *
 * In Markdown, the code of the default example for the framework being written, as one code block, and a sentence that
 * links the API of the component, which lists what the controls of the configurator set. `disableDemo` only affects the
 * Storefront.
 *
 * @example
 * ```tsx
 * import { PButton } from '@porsche-design-system/components-react';
 * …
 * ```
 *
 * Its properties, slots, events and CSS variables are listed in its [API](/components/button/api).
 */
export const Configurator = defineMarkdownComponent<ConfiguratorProps>('Configurator', ({ example }, { framework }) => {
  const api = apiRoute(example.id);
  const reference: RootContent[] = api
    ? [
        {
          type: 'paragraph',
          children: [
            { type: 'text', value: 'Its properties, slots, events and CSS variables are listed in its ' },
            { type: 'link', url: api, children: [{ type: 'text', value: 'API' }] },
            { type: 'text', value: '.' },
          ],
        },
      ]
    : [];
  return [{ type: 'code', lang: CODE_LANGUAGES[framework], value: example.code[framework] }, ...reference];
});
