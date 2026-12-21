import type { ComponentMeta, ControlledMeta } from '@porsche-design-system/component-meta';

export type ComponentApiProps = {
  api: ComponentMeta;
  /** Lists the sections of the API above it. */
  showTableOfContents?: boolean;
  /**
   * Explains the flags of the API below it; on by default. A page with several APIs turns it off and ends with one
   * `ComponentApiLegend` for all of them.
   */
  showLegend?: boolean;
  /** Set on every component after the first on one page, so its headings do not repeat the first one's ids. */
  headingIdPrefix?: string;
};

/** How a controlled prop is kept in sync: the event that belongs to it, and whether the component sets it itself. */
export type ControlledProp = Pick<ControlledMeta, 'event' | 'isInternallyMutated'>;

/** The controlled props of a component, by their name. */
export const getControlledProps = ({ controlledMeta = [] }: ComponentMeta): Record<string, ControlledProp> =>
  Object.fromEntries(
    controlledMeta.flatMap(({ props, event, isInternallyMutated }) =>
      props.map((prop) => [prop, { event, isInternallyMutated }])
    )
  );

/**
 * What a controlled prop asks of the code that uses it, as the text before the name of its event, the name and the
 * text after it, so each output can write the name as code.
 */
export const getControlledNote = ({ event, isInternallyMutated }: ControlledProp): [string, string, string] =>
  isInternallyMutated
    ? [
        'The component also changes it itself and reports that with the ',
        event,
        ' event, so you do not have to set it.',
      ]
    : ['The component does not change it itself: handle the ', event, ' event and set it yourself.'];

/** The components a child component is only valid in, e.g. `p-select` and `p-optgroup` for `p-select-option`. */
export const getRequiredParents = ({ requiredParent }: ComponentMeta): string[] =>
  requiredParent ? [requiredParent].flat() : [];
