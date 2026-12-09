import { readFile } from 'node:fs/promises';

const PARSER = new URL('../src/knowledge/mdx/renderMdxToMarkdown.ts', import.meta.url).href;

/** Loads an `.mdx` file as a module whose default export is its mdast tree, parsed in the main thread through `tsx`. */
export async function load(url, context, nextLoad) {
  if (!url.startsWith('file:') || !new URL(url).pathname.endsWith('.mdx')) {
    return nextLoad(url, context);
  }
  const source = await readFile(new URL(url), 'utf8');
  return {
    format: 'module',
    source: `import { parseMdxToMdast } from ${JSON.stringify(PARSER)};\nexport default parseMdxToMdast(${JSON.stringify(source)});\n`,
    shortCircuit: true,
  };
}
