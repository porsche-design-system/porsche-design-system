import { type Framework, frameworkSuffixMap } from '@porsche-design-system/shared';

/**
 * Framework-agnostic source names the wrapper packages by a placeholder, `components-{js|angular|react|vue}`; each
 * generated skill resolves it to the wrapper it ships in. A placeholder may name a part of the frameworks, in any
 * order, where something holds for those only (`{js|react|vue}`): it is resolved in the skill of each of them, and
 * stays as it is in the skill of a framework it doesn't name.
 */
const SUFFIXES = Object.values(frameworkSuffixMap).join('|');

const FRAMEWORK_PLACEHOLDER = new RegExp(`\\{((?:${SUFFIXES})(?:\\|(?:${SUFFIXES}))+)\\}`, 'g');

/** The line that tells a reader to replace the placeholder, which a skill does for them. */
const PLACEHOLDER_INSTRUCTION = new RegExp(
  `^.*Replace \\{((?:${SUFFIXES})(?:\\|(?:${SUFFIXES}))+)\\} with your framework[^\\n]*\\n?`,
  'gm'
);

export const resolveFrameworkPlaceholder = (markdown: string, framework: Framework): string => {
  const suffix = frameworkSuffixMap[framework];
  const names = (placeholder: string): boolean => placeholder.split('|').includes(suffix);
  return markdown
    .replace(PLACEHOLDER_INSTRUCTION, (line, placeholder: string) => (names(placeholder) ? '' : line))
    .replace(FRAMEWORK_PLACEHOLDER, (whole, placeholder: string) => (names(placeholder) ? suffix : whole));
};
