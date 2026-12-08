import type {
  ComponentMeta,
  CssVariableMeta,
  EventMeta,
  PropMeta,
  SlotMeta,
} from '@porsche-design-system/component-meta';
import { ICON_NAMES } from '@porsche-design-system/icons';
import type { PhrasingContent, RootContent } from 'mdast';
import { defineMarkdownComponent, subheading } from '../../../renderer/define';
import { tableOfContents } from '../../structure/TableOfContents/TableOfContents';
import { code, metaTable } from '../metaTable';

export type ComponentApiProps = {
  api: ComponentMeta;
  /** Lists the sections of the API above it. */
  showTableOfContents?: boolean;
};

type Flags = { isDeprecated?: boolean; isBreakpointCustomizable?: boolean; isExperimental?: boolean };

const text = (value: string): PhrasingContent => ({ type: 'text', value });

const lineBreak: PhrasingContent = { type: 'html', value: '<br>' };

/** What the Storefront marks with an icon next to a name, in words. */
const flags = ({ isDeprecated, isBreakpointCustomizable, isExperimental }: Flags): PhrasingContent[] => {
  const names = [
    isDeprecated && 'deprecated',
    isBreakpointCustomizable && 'breakpoint customizable',
    isExperimental && 'experimental',
  ].filter(Boolean);
  return names.length > 0 ? [text(' '), { type: 'emphasis', children: [text(`(${names.join(', ')})`)] }] : [];
};

/** A description as the component sources write it: names in backticks, and `@deprecated` or `@experimental`. */
const description = (value = ''): PhrasingContent[] =>
  value
    .replace(/\s*\n\s*/g, ' ')
    .split(/(`[^`]+`|@deprecated|@experimental)/)
    .filter(Boolean)
    .map((part): PhrasingContent => {
      if (part.startsWith('`')) {
        return { type: 'inlineCode', value: part.slice(1, -1) };
      }
      return part.startsWith('@') ? { type: 'strong', children: [text(part.slice(1))] } : text(part);
    });

const kebabCase = (name: string): string => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const PRIMITIVE_TYPES = ['string', 'number', 'boolean'];

/** A value a prop accepts, as it is written in code. `null` stands for a prop that is not set. */
const literal = (value: unknown): string => {
  if (value === null) {
    return 'undefined';
  }
  return typeof value === 'string' && !PRIMITIVE_TYPES.includes(value) ? `'${value}'` : String(value);
};

const union = (values: readonly unknown[]): PhrasingContent[] => code(values.map(literal).join(' | '));

const iconNames: ReadonlySet<unknown> = new Set(ICON_NAMES);

/** The route of the page that lists every icon name: the type of the `name` of `p-icon`. */
const ICON_NAMES_ROUTE = '/components/icon/api';

/** A union with more values than this is written below its table: one long cell widens every row of a table. */
const MAX_VALUES_IN_CELL = 30;

/** The long unions of a table, by the name of their type, to be written below it. */
type LongUnions = Map<string, readonly unknown[]>;

/**
 * The values of a union. One that holds every icon name next to others names those and refers to the icon names, about
 * 300 of them, which the API of `p-icon` lists. Another long one is listed below the table.
 */
const values = (type: string, allowed: readonly unknown[], longUnions: LongUnions): PhrasingContent[] => {
  const others = allowed.filter((value) => !iconNames.has(value));
  if (others.length > 0 && allowed.length - others.length === iconNames.size) {
    return [
      ...union(others),
      text(' or one of the '),
      { type: 'link', url: ICON_NAMES_ROUTE, children: [text(`${iconNames.size} icon names`)] },
    ];
  }
  if (allowed.length > MAX_VALUES_IN_CELL) {
    longUnions.set(type, allowed);
    return [text(`one of ${allowed.length} values, listed below the table`)];
  }
  return union(allowed);
};

/** The type of a prop: its name, the values it accepts, those that are deprecated, and its responsive form. */
const propType = (
  { type, allowedValues, deprecatedValues = [], isBreakpointCustomizable }: PropMeta,
  longUnions: LongUnions
): PhrasingContent[] => {
  const lines: PhrasingContent[][] = [];
  if (Array.isArray(allowedValues)) {
    const deprecated = allowedValues.filter((value) => deprecatedValues.includes(value as string));
    const recommended = allowedValues.filter((value) => !deprecated.includes(value));
    if (!type.includes('|') && !PRIMITIVE_TYPES.includes(type)) {
      lines.push(code(type));
    }
    if (recommended.length > 0) {
      lines.push(values(type, recommended, longUnions));
    }
    if (deprecated.length > 0) {
      lines.push([{ type: 'emphasis', children: [text('deprecated:')] }, text(' '), ...union(deprecated)]);
    }
  } else if (allowedValues && typeof allowedValues === 'object') {
    const entries = Object.entries(allowedValues as Record<string, unknown>).map(
      ([key, value]) =>
        `${/^[a-z]\w*$/i.test(key) ? key : `'${key}'`}?: ${Array.isArray(value) ? value.map(literal).join(' | ') : value}`
    );
    lines.push(code(`type ${type} = { ${entries.join('; ')} }`));
  } else {
    lines.push(code(type));
  }
  if (isBreakpointCustomizable) {
    lines.push(code(`BreakpointCustomizable<${type}>`));
  }
  return lines.flatMap((line, index) => (index > 0 ? [lineBreak, ...line] : line));
};

const defaultValue = ({ defaultValue: value }: PropMeta): PhrasingContent[] => {
  if (typeof value === 'string') {
    return code(`'${value}'`);
  }
  return code(value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value ?? 'undefined'));
};

const BREAKPOINT_CUSTOMIZABLE = `type BreakpointCustomizable<T> = {
  base: T;
  xs?: T;
  s?: T;
  m?: T;
  l?: T;
  xl?: T;
  xxl?: T;
};`;

const section = (title: string, ...content: RootContent[]): RootContent[] => [subheading([text(title)]), ...content];

const properties = (propsMeta: NonNullable<ComponentMeta['propsMeta']>): RootContent[] => {
  const props = Object.entries(propsMeta).sort(([a], [b]) => a.localeCompare(b));
  const longUnions: LongUnions = new Map();
  return section(
    'Properties',
    ...(props.some(([, meta]) => meta.isBreakpointCustomizable)
      ? [{ type: 'code', lang: 'ts', value: BREAKPOINT_CUSTOMIZABLE } as const]
      : []),
    ...metaTable<[string, PropMeta]>(props, [
      { label: 'Property', cell: ([name, meta]) => [...code(name), ...flags(meta)] },
      { label: 'Attribute', cell: ([name]) => code(kebabCase(name)) },
      { label: 'Description', cell: ([, meta]) => description(meta.description) },
      { label: 'Type', cell: ([, meta]) => propType(meta, longUnions) },
      { label: 'Default', cell: ([, meta]) => defaultValue(meta) },
    ]),
    ...[...longUnions].map(
      ([type, allowed]): RootContent => ({
        type: 'paragraph',
        children: [
          ...code(type),
          text(': '),
          ...allowed.flatMap((value, index) => [...(index > 0 ? [text(', ')] : []), ...code(literal(value))]),
        ],
      })
    )
  );
};

const events = (eventsMeta: NonNullable<ComponentMeta['eventsMeta']>): RootContent[] =>
  section(
    'Events',
    ...metaTable<[string, EventMeta]>(Object.entries(eventsMeta), [
      { label: 'Event', cell: ([name, meta]) => [...code(name), ...flags(meta)] },
      { label: 'Description', cell: ([, meta]) => description(meta.description) },
      {
        label: 'Type',
        cell: ([, { type, typeDetail }]) => [
          ...code(`CustomEvent<${type}>`),
          ...(typeDetail ? [lineBreak, ...code(`type ${type} = ${typeDetail}`)] : []),
        ],
      },
    ])
  );

const slots = (slotsMeta: NonNullable<ComponentMeta['slotsMeta']>): RootContent[] =>
  section(
    'Slots',
    ...metaTable<[string, SlotMeta]>(Object.entries(slotsMeta), [
      {
        label: 'Slot',
        cell: ([name, meta]) => [...code(name === '' ? '<slot>' : `<slot name="${name}">`), ...flags(meta)],
      },
      { label: 'Description', cell: ([, meta]) => description(meta.description) },
    ])
  );

const cssVariables = (cssVariablesMeta: NonNullable<ComponentMeta['cssVariablesMeta']>): RootContent[] =>
  section(
    'CSS Variables',
    ...metaTable<[string, CssVariableMeta]>(Object.entries(cssVariablesMeta), [
      { label: 'CSS Variable', cell: ([name, meta]) => [...code(name), ...flags(meta)] },
      { label: 'Description', cell: ([, meta]) => description(meta.description) },
      { label: 'Default', cell: ([, meta]) => code(meta.defaultValue) },
    ])
  );

/**
 * Props, events, slots and CSS variables of a component.
 *
 * In Markdown, a table per section, each under its heading one level below the heading before it, and the table of
 * contents of the sections above them unless `showTableOfContents` is off. A name is followed by what the Storefront
 * marks with an icon, in words: deprecated, breakpoint customizable, experimental. A type names the values it accepts,
 * the deprecated ones apart. A union of more than 30 values is listed below its table, as one long cell widens every
 * row; one with every icon name refers to the API of `p-icon`, which lists them.
 *
 * @example
 * ## Properties
 *
 * | Property           | Attribute | Description                      | Type                                              | Default     |
 * | ------------------ | --------- | -------------------------------- | ------------------------------------------------- | ----------- |
 * | `variant`          | `variant` | Sets the visual style.           | `ButtonVariant`<br>`'primary' \| 'secondary'`     | `'primary'` |
 */
export const ComponentApi = defineMarkdownComponent<ComponentApiProps>(
  'ComponentApi',
  ({ api: { propsMeta, eventsMeta, slotsMeta, cssVariablesMeta }, showTableOfContents = true }) => [
    ...(showTableOfContents
      ? tableOfContents([
          ...(propsMeta ? ['Properties'] : []),
          ...(eventsMeta ? ['Events'] : []),
          ...(slotsMeta ? ['Slots'] : []),
          ...(cssVariablesMeta ? ['CSS Variables'] : []),
        ])
      : []),
    ...(propsMeta ? properties(propsMeta) : []),
    ...(eventsMeta ? events(eventsMeta) : []),
    ...(slotsMeta ? slots(slotsMeta) : []),
    ...(cssVariablesMeta ? cssVariables(cssVariablesMeta) : []),
  ]
);
