import type { ComponentMeta, PropMeta } from '@porsche-design-system/component-meta';
import { kebabCase } from 'change-case';
import { getFlags } from '@/utils/getFlags';
import { H2 } from '../../elements/Typography';
import { MetaTable } from '../MetaTable';
import { type ControlledProp, getControlledNote } from './ComponentApi.contract';
import { formatDescription, formatPropDefaultValue, formatPropType } from './formatting';

type ApiPropsProps = {
  propsMeta: NonNullable<ComponentMeta['propsMeta']>;
  /** The controlled props, by their name: each is marked, and its description ends with what it asks for. */
  controlledProps: Record<string, ControlledProp>;
};

const ControlledNote = ({ controlled }: { controlled: ControlledProp }) => {
  const [before, event, after] = getControlledNote(controlled);
  return (
    <>
      {' '}
      {before}
      <code>{event}</code>
      {after}
    </>
  );
};

const breakpointCustomizableType = `type BreakpointCustomizable<T> = {
  base: T;
  xs?: T;
  s?: T;
  m?: T;
  l?: T;
  xl?: T;
  xxl?: T;
};`;

export const ApiProps = ({ propsMeta, controlledProps }: ApiPropsProps) => {
  const sortedPropsMeta = Object.entries(propsMeta).sort(([keyA], [keyB]) => keyA.localeCompare(keyB));
  const hasBreakpointCustomizable = Object.values(propsMeta).some((propMeta) => propMeta.isBreakpointCustomizable);

  return (
    <>
      <H2>Properties</H2>
      {hasBreakpointCustomizable && <code>{breakpointCustomizableType}</code>}
      <MetaTable<[string, PropMeta]>
        caption="Properties"
        className="mt-static-md"
        items={sortedPropsMeta}
        getKey={([propName]) => propName}
        columns={[
          {
            label: 'Property',
            className: 'align-top',
            cell: ([propName, propMeta]) => (
              <code>
                {propName} {getFlags(propMeta)}
                {propName in controlledProps && (
                  <span role="img" aria-label="controlled">
                    🔁
                  </span>
                )}
              </code>
            ),
          },
          { label: 'Attribute', className: 'align-top', cell: ([propName]) => <code>{kebabCase(propName)}</code> },
          {
            label: 'Description',
            className: 'min-w-40 align-top',
            multiline: true,
            cell: ([propName, propMeta]) => (
              <>
                <span dangerouslySetInnerHTML={{ __html: formatDescription(propMeta) }} />
                {propName in controlledProps && <ControlledNote controlled={controlledProps[propName]} />}
              </>
            ),
          },
          {
            label: 'Type',
            className: 'align-top',
            cell: ([, propMeta]) => <span dangerouslySetInnerHTML={{ __html: formatPropType(propMeta) }} />,
          },
          { label: 'Default', className: 'align-top', cell: ([, propMeta]) => formatPropDefaultValue(propMeta) },
        ]}
      />
    </>
  );
};
