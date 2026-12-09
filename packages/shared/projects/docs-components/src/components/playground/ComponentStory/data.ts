import type { Framework } from '@porsche-design-system/shared/models';

/** The info string of the fence of a framework's code: the extension of its file, as the skills name them. */
export const CODE_LANGUAGES = {
  'vanilla-js': 'html',
  angular: 'ts',
  react: 'tsx',
  vue: 'vue',
} as const satisfies Record<Framework, string>;
