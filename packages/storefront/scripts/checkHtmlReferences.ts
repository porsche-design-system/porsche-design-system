import path from 'node:path';
import { getBasePath } from '../src/utils/getBasePath';
import { findBrokenReferences } from '../src/utils/htmlReferences';

/**
 * Fails the build for a reference in the exported HTML that doesn't resolve to a file of the export below this build's
 * base path (`src/utils/htmlReferences.ts`). Runs after `next build`, whose export it reads; CI builds the production
 * Storefront with the slug it deploys it under, which is where a missing base path shows.
 */

const outDir = path.resolve(__dirname, '../dist');
const broken = findBrokenReferences(outDir, getBasePath());

if (broken.length > 0) {
  console.error(
    `[storefront] ${broken.length} reference(s) in the HTML don't resolve below the base path "/${getBasePath()}":\n` +
      broken.map(({ reference, file, reason }) => `  ${reference} in ${file}: ${reason}`).join('\n')
  );
  process.exit(1);
}
