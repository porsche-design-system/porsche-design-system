import { defineMarkdownComponent } from '../../../renderer/define';

export type DependencyListProps = {
  /** Package specifiers with their version, e.g. `react@19`. */
  items: string[];
};

/**
 * The dependencies a guide is based on.
 *
 * In Markdown, a bullet list with one inline code item per dependency, so an agent can copy the specifiers as they are.
 *
 * @example
 * - `vite@8`
 * - `@porsche-design-system/components-react@4`
 */
export const DependencyList = defineMarkdownComponent<DependencyListProps>('DependencyList', ({ items }) => [
  {
    type: 'list',
    ordered: false,
    spread: false,
    children: items.map((item) => ({
      type: 'listItem',
      spread: false,
      children: [{ type: 'paragraph', children: [{ type: 'inlineCode', value: item }] }],
    })),
  },
]);
