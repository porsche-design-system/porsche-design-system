import { type ComponentMeta, componentMeta } from '@porsche-design-system/component-meta';
import type { ListItem, PhrasingContent } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import { getControlledProps } from '../ComponentApi/ComponentApi.contract';
import { code } from '../metaTable.md';

type Flags = { isDeprecated?: boolean; isControlled?: boolean; isExperimental?: boolean };

const text = (value: string): PhrasingContent => ({ type: 'text', value });

const flags = ({ isDeprecated, isControlled, isExperimental }: Flags): PhrasingContent[] => {
  const names = [isDeprecated && 'deprecated', isControlled && 'controlled', isExperimental && 'experimental'].filter(
    Boolean
  );
  return names.length > 0 ? [text(` (${names.join(', ')})`)] : [];
};

/** Names as inline code, each followed by its status, separated by commas. */
const names = (entries: [string, Flags][]): PhrasingContent[] =>
  entries.flatMap(([name, meta], index) => [...(index > 0 ? [text(', ')] : []), ...code(name), ...flags(meta)]);

/** A component with a page of its own links its API; a child is documented on the page of its parent. */
const component = (tagName: string, meta: ComponentMeta): PhrasingContent[] => [
  meta.isChunked && !meta.requiredParent
    ? { type: 'link', url: `/components/${tagName.replace(/^p-/, '')}/api`, children: code(tagName) }
    : code(tagName)[0],
  ...flags(meta),
];

/** The props of a component, each with whether it is controlled, which its meta says apart from its props. */
const props = (meta: ComponentMeta): [string, Flags & { isRequired?: boolean }][] => {
  const controlled = getControlledProps(meta);
  return Object.entries(meta.propsMeta ?? {}).map(([name, prop]) => [
    name,
    { ...prop, isControlled: name in controlled },
  ]);
};

const ASPECTS: { label: string; names: (meta: ComponentMeta) => [string, Flags][] }[] = [
  { label: 'Properties', names: props },
  { label: 'Required properties', names: (meta) => props(meta).filter(([, prop]) => prop.isRequired) },
  { label: 'Events', names: (meta) => Object.entries(meta.eventsMeta ?? {}) },
  { label: 'Named slots', names: (meta) => Object.entries(meta.slotsMeta ?? {}).filter(([name]) => name !== '') },
  { label: 'Nested components', names: (meta) => (meta.nestedComponents ?? []).map((tagName) => [tagName, {}]) },
];

const item = (children: ListItem['children']): ListItem => ({ type: 'listItem', spread: false, children });

/**
 * The props, events and slots of every component, side by side.
 *
 * In Markdown, a list with an item per component, where the Storefront has a table with a column per component: its
 * props with the required ones apart, its events, its named slots and the components it nests, each name followed by
 * its status and, for a prop, whether it is controlled. A table of them, padded to its widest cell, would take most of what a file may hold. The values of a
 * prop, which the Storefront shows on demand, are in the API of its component, which the item links.
 *
 * @example
 * - [`p-accordion`](/components/accordion/api)
 *   - Properties: `heading`, `open`
 *   - Events: `update`
 *   - Named slots: `summary`
 *   - Nested components: `p-icon`
 */
export const ComponentOverview = defineMarkdownComponent<object>('ComponentOverview', () => [
  {
    type: 'list',
    ordered: false,
    spread: false,
    children: Object.entries(componentMeta)
      .filter(([, meta]) => !meta.isInternal)
      .map(([tagName, meta]) => {
        const aspects = ASPECTS.map(({ label, names: namesOf }) => ({ label, entries: namesOf(meta) })).filter(
          ({ entries }) => entries.length > 0
        );
        return item([
          { type: 'paragraph', children: component(tagName, meta) },
          ...(aspects.length > 0
            ? [
                {
                  type: 'list',
                  ordered: false,
                  spread: false,
                  children: aspects.map(({ label, entries }) =>
                    item([{ type: 'paragraph', children: [text(`${label}: `), ...names(entries)] }])
                  ),
                } as const,
              ]
            : []),
        ]);
      }),
  },
]);
