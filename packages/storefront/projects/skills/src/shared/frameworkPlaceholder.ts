import { type Framework, frameworkSuffixMap } from '@porsche-design-system/shared';

/**
 * Framework-agnostic source names the wrapper packages by this placeholder; each generated skill resolves it to the
 * wrapper it ships in.
 */
const FRAMEWORK_PLACEHOLDER = '{js|angular|react|vue}';

const PLACEHOLDER_INSTRUCTION = /^.*Replace \{js\|angular\|react\|vue\} with your framework[^\n]*\n?/gm;

export const resolveFrameworkPlaceholder = (markdown: string, framework: Framework): string =>
  markdown.replace(PLACEHOLDER_INSTRUCTION, '').replaceAll(FRAMEWORK_PLACEHOLDER, frameworkSuffixMap[framework]);
