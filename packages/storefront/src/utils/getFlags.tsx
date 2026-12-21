import type React from 'react';
import { Fragment } from 'react';

const FLAGS = [
  { key: 'isDeprecated', label: 'deprecated', icon: '🚫' },
  { key: 'isBreakpointCustomizable', label: 'breakpoint customizable', icon: '🛠' },
  { key: 'isControlled', label: 'controlled', icon: '🔁' },
  { key: 'isExperimental', label: 'experimental', icon: '🧪' },
] as const;

export type FlagKey = (typeof FLAGS)[number]['key'];

type Flags = Partial<Record<FlagKey, boolean>>;

/** What a component, a prop, an event, a slot or a CSS variable is marked with, as icons separated by a space. */
export const getFlags = <T extends Flags>(meta: T): React.JSX.Element => (
  <>
    {FLAGS.filter(({ key }) => meta[key]).map(({ key, label, icon }, index) => (
      <Fragment key={key}>
        {index > 0 && ' '}
        <span role="img" aria-label={label}>
          {icon}
        </span>
      </Fragment>
    ))}
  </>
);

/** The flags that mark at least one of the entries, for a legend that explains only the icons a reader sees. */
export const getFlagKeys = (entries: readonly Flags[]): FlagKey[] =>
  FLAGS.filter(({ key }) => entries.some((entry) => entry[key])).map(({ key }) => key);

type FlagsLegendProps = {
  flags: readonly FlagKey[];
  className?: string;
};

/** What the icons of `getFlags` stand for, one per line; nothing without a flag. */
export const FlagsLegend = ({ flags, className }: FlagsLegendProps): React.JSX.Element | null =>
  flags.length > 0 ? (
    <ul className={className}>
      {FLAGS.filter(({ key }) => flags.includes(key)).map(({ key, label, icon }) => (
        <li key={key}>
          {icon} = {label}
        </li>
      ))}
    </ul>
  ) : null;
