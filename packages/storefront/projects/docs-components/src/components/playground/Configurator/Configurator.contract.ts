import type { DocsCodeExample } from '../../examples/examples.contract';

export type ConfiguratorProps = {
  /** The component's default example: `import buttonDefault from '@porsche-design-system/examples/components/button/default'`. */
  example: DocsCodeExample;
  /** Shows a framework example's code without its preview. */
  disableDemo?: boolean;
};
