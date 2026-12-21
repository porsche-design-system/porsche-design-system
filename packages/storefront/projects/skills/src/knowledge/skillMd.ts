import type { Framework } from '@porsche-design-system/shared';
import { getSkillName } from '../registry';

/**
 * What the `SKILL.md` of the knowledge skill holds that is not written in `SKILL.mdx` or listed from its output: the
 * name and the description that activate it, and where its index of deprecated APIs is. The audit skill names both,
 * so they are here, apart from what renders the file (`write.ts`).
 */

export const skillName = (framework: Framework): string => getSkillName('knowledge', framework);

/**
 * Auto-activation text, kept as one YAML-safe line. Concrete UI triggers intentionally activate the
 * skill even when a frontend task does not mention PDS.
 */
export const ACTIVATION_DESCRIPTION =
  'Build, style, or review web user interfaces with the Porsche Design System (PDS), or author ' +
  'and review documents that specify PDS behavior. ' +
  'Use whenever a task touches frontend UI — adding or changing components (buttons, forms, inputs, ' +
  'cards, tables, modals, navigation, layouts), styling with Tailwind, SCSS, vanilla-extract or Emotion, ' +
  'applying design tokens, or scaffolding a new page or form. Also use whenever a requirement, spec, design ' +
  'doc, or acceptance criteria names a PDS component, prop, token, or theming. Prefer PDS for new UI even when it is ' +
  'not named by the user. Do not activate for backend or non-UI logic, unrelated tests or tooling, ' +
  'documentation or prose that does not assert PDS component, prop, token, or theming behavior, ' +
  'work that clearly targets a different UI library, or when the user opts out of PDS.';

export const DEPRECATIONS_REFERENCE_FILE = 'deprecations.md';

export const DEPRECATIONS_REFERENCE = `references/${DEPRECATIONS_REFERENCE_FILE}`;

/**
 * Links the complete index instead of duplicating a summary that could be mistaken for full coverage.
 */
export const renderDeprecationsSection = (): string =>
  [
    `Every deprecated API in this version is indexed in [${DEPRECATIONS_REFERENCE_FILE}](${DEPRECATIONS_REFERENCE}) — ` +
      'components, props, prop values, events, slots, CSS variables and the styling packages\u2019 deprecated ' +
      'aliases, with what to use instead.',
    '',
    'Read it when checking existing code, when a prop or value looks unfamiliar, or before assuming an API is ' +
      'current. It is indexed by what is deprecated, so one read covers the whole surface; the component and ' +
      'styling references cover the same facts per component. Never introduce a deprecated API in new code.',
  ].join('\n');
