import { resolve } from 'node:path';
import { vitestConfig } from '@porsche-design-system/testing/vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default mergeConfig(
  vitestConfig,
  defineConfig({
    test: {
      root: resolve(import.meta.dirname, '../../../'),
      include: ['tests/unit/specs/**/*.spec.ts'],
      // The MDX specs render in a Node process of their own, with the hook, which compiles every fixture first.
      testTimeout: 20000,
    },
  })
);
