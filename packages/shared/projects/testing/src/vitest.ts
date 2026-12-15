import { configDefaults, type Plugin, type ViteUserConfig } from 'vitest/config';

// Vitest fails obsolete snapshots only in CI, where it resolves `updateSnapshot` to `none`. A local run passes with
// them, so this plugin fails it too.
const obsoleteSnapshotsPlugin: Plugin = {
  name: 'pds-obsolete-snapshots',
  configureVitest({ vitest }) {
    // A reporter added here runs next to the ones from the config or the command line.
    vitest.config.reporters.push({
      onTestRunEnd() {
        const { unchecked, didUpdate, uncheckedKeysByFile } = vitest.snapshot.summary;
        if (unchecked === 0 || didUpdate || vitest.config.snapshotOptions.updateSnapshot === 'none') {
          return;
        }
        vitest.logger.error('Obsolete snapshots found. Run with -u to remove them.');
        for (const { filePath, keys } of uncheckedKeysByFile) {
          vitest.logger.error(filePath);
          for (const key of keys) {
            vitest.logger.error(`  ${key}`);
          }
        }
        process.exitCode = 1;
      },
    });
  },
};

// Node loads this file directly, because Vite's config bundler externalizes this package. So it has no relative
// imports, and the guard is a separate export that Vitest loads.
export const vitestConfig: ViteUserConfig = {
  plugins: [obsoleteSnapshotsPlugin],
  test: {
    // Vitest 5 truncates interpolated values in `test.each` titles at 40 chars, which hides the
    // values that distinguish cases and collapses distinct snapshot keys into one. 0 is no way out,
    // because Vitest 5.0.2 then cuts the last character off every string a `$name` placeholder prints.
    taskTitleValueFormatTruncate: Number.MAX_SAFE_INTEGER,
    // Vitest 5's default, stated so every mock setting is visible here.
    clearMocks: true,
    restoreMocks: true,
    // A package can only append to this array, so it keeps Vitest's defaults.
    exclude: [...configDefaults.exclude, '**/dist/**'],
    // Arrays concatenate in mergeConfig, so no package can drop the guard. Package setup files run after it.
    setupFiles: ['@porsche-design-system/testing/vitest-console-guard'],
  },
};
