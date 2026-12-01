import { resolve } from 'node:path';
import { getReactAliases } from '@porsche-design-system/docs-components/aliases';
import { vitestConfig } from '@porsche-design-system/testing/vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default mergeConfig(
  vitestConfig,
  defineConfig({
    resolve: {
      alias: [
        // Like Next: the React implementation of each component of `@porsche-design-system/docs-components`.
        ...Object.entries(getReactAliases(resolve(import.meta.dirname, '../../../src/components/mdx'))).map(
          ([find, replacement]) => ({ find: new RegExp(`^${find}$`), replacement })
        ),
        { find: '@', replacement: resolve(import.meta.dirname, '../../../src') },
      ],
    },
    test: {
      environment: 'jsdom',
      root: resolve(import.meta.dirname, '../../../'),
      include: ['**/**/*.spec.{tsx,ts}'],
      exclude: ['projects/**'],
      testTimeout: 10000,
      setupFiles: './tests/unit/config/vitest.setup.ts',
    },
  })
);
