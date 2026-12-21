import * as fs from 'node:fs';
import * as path from 'node:path';
import { applyRules, searchIndexRules, searchRoutes } from './searchIndexRules';

const distDir = path.resolve(import.meta.dirname, '../dist');

const buildSearchIndex = async () => {
  // `pagefind` exports only an `import` condition, so a CommonJS `require` of it cannot be resolved.
  const { close, createIndex } = await import('pagefind');

  try {
    const { errors, index } = await createIndex();
    if (!index) throw new Error(`Pagefind did not start. ${errors.join(' ')}`);

    const failures: string[] = [];
    let indexed = 0;

    for (const { route, ...context } of searchRoutes) {
      const file = path.join(distDir, route, 'index.html');
      if (!fs.existsSync(file)) {
        failures.push(`${route} has no file ${file}`);
        continue;
      }

      const { html, reports } = applyRules(fs.readFileSync(file, 'utf8'), searchIndexRules, context);
      // Pagefind drops a page without a body, since the other pages have one.
      const ruleFailures = searchIndexRules.flatMap(({ enabled, selector, action }, ruleIndex) => {
        const { matches, error } = reports[ruleIndex];
        if (error) return [`${route} rule ${selector} failed. ${error}`];
        if (enabled && action === 'body' && matches !== 1) return [`${route} has ${matches} body elements ${selector}`];
        return [];
      });
      if (ruleFailures.length) {
        failures.push(...ruleFailures);
        continue;
      }

      const { errors } = await index.addHTMLFile({ url: `${route}/`, content: html });
      failures.push(...errors.map((error) => `${route} ${error}`));
      if (!errors.length) indexed += 1;
    }

    console.log(`Pagefind - indexed ${indexed} of ${searchRoutes.length} routes, ${failures.length} errors`);
    for (const failure of failures) console.log(failure);

    if (failures.length) {
      process.exitCode = 1;
      return;
    }

    const outputPath = path.join(distDir, 'pagefind');
    // `next build` copies `public/` into `dist/`, so the dev copy of an older index would end up in this one.
    fs.rmSync(outputPath, { recursive: true, force: true });
    const { errors: writeErrors } = await index.writeFiles({ outputPath });
    if (writeErrors.length) throw new Error(writeErrors.join('\n'));
  } finally {
    await close();
  }
};

buildSearchIndex().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
