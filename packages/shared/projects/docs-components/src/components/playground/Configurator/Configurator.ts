import { declareMarkdownComponent } from '../../../renderer/define';
import type { DocsCodeExample } from '../../examples/types';

export type ConfiguratorProps = {
  /** The component's default example: `import buttonDefault from '@porsche-design-system/examples/components/button/default'`. */
  example: DocsCodeExample;
  /** Shows a framework example's code without its preview. */
  disableDemo?: boolean;
};

/**
 * The playground of a component's default example: the configurator with its controls for a story, or the code and
 * preview of a framework example, for a component without a declarative default (e.g. `p-toast`).
 */
export const Configurator = declareMarkdownComponent<ConfiguratorProps>('Configurator');
