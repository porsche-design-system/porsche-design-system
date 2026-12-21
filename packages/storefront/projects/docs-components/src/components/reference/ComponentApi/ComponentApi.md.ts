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
import { tableOfContents } from '../../structure/TableOfContents/TableOfContents.md';
import { code, inlineMarkdown, metaTable } from '../metaTable.md';
import {
  type ComponentApiProps,
  type ControlledProp,
  getControlledNote,
  getControlledProps,
  getRequiredParents,
} from './ComponentApi.contract';

type Flags = {
  isRequired?: boolean;
  isDeprecated?: boolean;
  isBreakpointCustomizable?: boolean;
  isControlled?: boolean;
  isExperimental?: boolean;
};

const text = (value: string): PhrasingContent => ({ type: 'text', value });

const lineBreak: PhrasingContent = { type: 'html', value: '<br>' };

/** What the Storefront marks with an icon next to a name, in words, and that a prop is required. */
const flags = ({
  isRequired,
  isDeprecated,
  isBreakpointCustomizable,
  isControlled,
  isExperimental,
}: Flags): PhrasingContent[] => {
  const names = [
    isRequired && 'required',
    isDeprecated && 'deprecated',
    isBreakpointCustomizable && 'breakpoint customizable',
    isControlled && 'controlled',
    isExperimental && 'experimental',
  ].filter(Boolean);
  return names.length > 0 ? [text(' '), { type: 'emphasis', children: [text(`(${names.join(', ')})`)] }] : [];
};

/**
 * A description as the component sources write it: bold, names in backticks and links as inline Markdown, and
 * `@deprecated` or `@experimental`.
 */
const description = (value = ''): PhrasingContent[] =>
  inlineMarkdown(value).flatMap((node) =>
    node.type === 'text'
      ? node.value
          .split(/(@deprecated|@experimental)/)
          .filter(Boolean)
          .map(
            (part): PhrasingContent =>
              part.startsWith('@') ? { type: 'strong', children: [text(part.slice(1))] } : text(part)
          )
      : [node]
  );

const kebabCase = (name: string): string => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const PRIMITIVE_TYPES = ['string', 'number', 'boolean'];

/** The keywords the component meta lists as the values of a prop whose type is a union of types, not of values. */
const TYPE_KEYWORDS = new Set([...PRIMITIVE_TYPES, 'null', 'undefined', 'object']);

/**
 * Whether the values of a prop stand for types: its type is written as a union (`string | number | null`,
 * `string[] | number[] | null`), or every value is the keyword of a type. The type itself then says what the prop
 * accepts; `'number'` among the values of `PinCodeType` is a value.
 */
const isUnionOfTypes = (type: string, allowed: readonly unknown[]): boolean =>
  type.includes('|') || allowed.every((value) => typeof value === 'string' && TYPE_KEYWORDS.has(value));

/** A value a prop accepts, as it is written in code. `null` stands for a prop that is not set. */
const literal = (value: unknown): string => {
  if (value === null) {
    return 'undefined';
  }
  return typeof value === 'string' ? `'${value}'` : String(value);
};

const union = (values: readonly unknown[]): PhrasingContent[] => code(values.map(literal).join(' | '));

const iconNames: ReadonlySet<unknown> = new Set(ICON_NAMES);

/** The route of the page that lists every icon name: the type of the `name` of `p-icon`. */
const ICON_NAMES_ROUTE = '/components/icon/api';

/** A union with more values than this is written below its table: one long cell widens every row of a table. */
const MAX_VALUES_IN_CELL = 30;

/** The long unions of a table, to be written below it: the name of their type, and whether these values are deprecated. */
type LongUnions = { type: string; isDeprecated: boolean; values: readonly unknown[] }[];

/**
 * The values of a union. One that holds every icon name next to others names those and refers to the icon names, about
 * 300 of them, which the API of `p-icon` lists. Another long one is listed below the table.
 */
const values = (
  type: string,
  allowed: readonly unknown[],
  longUnions: LongUnions,
  isDeprecated = false
): PhrasingContent[] => {
  const others = allowed.filter((value) => !iconNames.has(value));
  if (others.length > 0 && allowed.length - others.length === iconNames.size) {
    return [
      ...union(others),
      text(' or one of the '),
      { type: 'link', url: ICON_NAMES_ROUTE, children: [text(`${iconNames.size} icon names`)] },
    ];
  }
  if (allowed.length > MAX_VALUES_IN_CELL) {
    longUnions.push({ type, isDeprecated, values: allowed });
    return [text(`${isDeprecated ? '' : 'one of '}${allowed.length} values, listed below the table`)];
  }
  return union(allowed);
};

/** The type of a prop: its name, the values it accepts, those that are deprecated, and its responsive form. */
const propType = (
  { type, allowedValues, deprecatedValues = [], isBreakpointCustomizable }: PropMeta,
  longUnions: LongUnions
): PhrasingContent[] => {
  const lines: PhrasingContent[][] = [];
  if (Array.isArray(allowedValues) && !isUnionOfTypes(type, allowedValues)) {
    const deprecated = allowedValues.filter((value) => deprecatedValues.includes(value as string));
    const recommended = allowedValues.filter((value) => !deprecated.includes(value));
    lines.push(code(type));
    if (recommended.length > 0) {
      lines.push(values(type, recommended, longUnions));
    }
    if (deprecated.length > 0) {
      lines.push([
        { type: 'emphasis', children: [text('deprecated:')] },
        text(' '),
        ...values(type, deprecated, longUnions, true),
      ]);
    }
  } else if (allowedValues && typeof allowedValues === 'object' && !Array.isArray(allowedValues)) {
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

/** What a controlled prop asks of the code that uses it, after its description. */
const controlledNote = (controlled: ControlledProp | undefined): PhrasingContent[] => {
  if (!controlled) {
    return [];
  }
  const [before, event, after] = getControlledNote(controlled);
  return [text(` ${before}`), ...code(event), text(after)];
};

const properties = (
  propsMeta: NonNullable<ComponentMeta['propsMeta']>,
  controlled: Record<string, ControlledProp>
): RootContent[] => {
  const props = Object.entries(propsMeta).sort(([a], [b]) => a.localeCompare(b));
  const longUnions: LongUnions = [];
  return section(
    'Properties',
    ...(props.some(([, meta]) => meta.isBreakpointCustomizable)
      ? [{ type: 'code', lang: 'ts', value: BREAKPOINT_CUSTOMIZABLE } as const]
      : []),
    ...metaTable<[string, PropMeta]>(props, [
      {
        label: 'Property',
        cell: ([name, meta]) => [...code(name), ...flags({ ...meta, isControlled: name in controlled })],
      },
      { label: 'Attribute', cell: ([name]) => code(kebabCase(name)) },
      {
        label: 'Description',
        cell: ([name, meta]) => [...description(meta.description), ...controlledNote(controlled[name])],
      },
      { label: 'Type', cell: ([, meta]) => propType(meta, longUnions) },
      { label: 'Default', cell: ([, meta]) => defaultValue(meta) },
    ]),
    ...longUnions.map(
      ({ type, isDeprecated, values: allowed }): RootContent => ({
        type: 'paragraph',
        children: [
          ...code(type),
          text(isDeprecated ? ' (deprecated): ' : ': '),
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

/** The components a child component is only valid in: "Only valid inside `p-select` or `p-optgroup`." */
const requiredParents = (parents: string[]): RootContent[] =>
  parents.length > 0
    ? [
        {
          type: 'paragraph',
          children: [
            text('Only valid inside '),
            ...parents.flatMap((parent, index) => [
              ...(index > 0 ? [text(index === parents.length - 1 ? ' or ' : ', ')] : []),
              ...code(parent),
            ]),
            text('.'),
          ],
        },
      ]
    : [];

/**
 * Props, events, slots and CSS variables of a component.
 *
 * In Markdown, a table per section, each under its heading one level below the heading before it, and the table of
 * contents of the sections above them unless `showTableOfContents` is off. A name is followed by what the Storefront
 * marks with an icon, in words: deprecated, breakpoint customizable, controlled, experimental; a required prop is
 * marked as well. The description of a controlled prop ends with what it asks of the code that uses it: whether to set
 * it on its event. A type names the values it accepts, the deprecated ones apart; a prop whose values are types is
 * written as its type. A union of more than 30 values is listed below its table, as one long cell widens every row; one
 * with every icon name refers to the API of `p-icon`, which lists them. The API of a child component starts with the
 * components it is only valid in. `showLegend` only affects the Storefront, whose legend explains the icons.
 * `headingIdPrefix` only affects the Storefront.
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
  ({ api, showTableOfContents = true }) => {
    const { propsMeta, eventsMeta, slotsMeta, cssVariablesMeta } = api;
    return [
      ...requiredParents(getRequiredParents(api)),
      ...(showTableOfContents
        ? tableOfContents([
            ...(propsMeta ? ['Properties'] : []),
            ...(eventsMeta ? ['Events'] : []),
            ...(slotsMeta ? ['Slots'] : []),
            ...(cssVariablesMeta ? ['CSS Variables'] : []),
          ])
        : []),
      ...(propsMeta ? properties(propsMeta, getControlledProps(api)) : []),
      ...(eventsMeta ? events(eventsMeta) : []),
      ...(slotsMeta ? slots(slotsMeta) : []),
      ...(cssVariablesMeta ? cssVariables(cssVariablesMeta) : []),
    ];
  }
);
