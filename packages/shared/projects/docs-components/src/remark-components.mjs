import { visit } from 'unist-util-visit';

const PACKAGE = '@porsche-design-system/docs-components/';

/**
 * Fails the compilation of an MDX file that renders a component it doesn't import from
 * `@porsche-design-system/docs-components`, so every component a page uses has a contract and a Markdown
 * implementation, wherever the MDX lives. Composed MDX may come from anywhere: a default import of an `.mdx` file
 * (`<License />`) or a fragment of a data module (`<buttonMeta.introduction />`). Runs in Next and in the Markdown
 * build, which both compile MDX with the plugins of `mdx-options.mjs`.
 *
 * @returns {(tree: import('mdast').Root, file: import('vfile').VFile) => void}
 */
export default function remarkComponents() {
  return (tree, file) => {
    /** @type {Map<string, string>} */
    const imports = new Map();
    visit(tree, 'mdxjsEsm', (node) => {
      for (const statement of node.data?.estree?.body ?? []) {
        if (statement.type === 'ImportDeclaration') {
          for (const specifier of statement.specifiers) {
            imports.set(specifier.local.name, String(statement.source.value));
          }
        }
      }
    });

    visit(tree, ['mdxJsxFlowElement', 'mdxJsxTextElement'], (node) => {
      const { name } = /** @type {{ name?: string | null }} */ (node);
      // HTML elements, which the renderers check themselves, fragments (`<>`) and member expressions (fragments).
      if (!name || !/^[A-Z]/.test(name) || name.includes('.')) {
        return;
      }
      const source = imports.get(name);
      if (source?.startsWith(PACKAGE) || source?.endsWith('.mdx')) {
        return;
      }
      file.fail(
        `<${name}> must be imported from ${PACKAGE}<topic>/<Name>${source ? `, not from ${source}` : ''}, so it renders to Markdown too.`,
        node,
        'docs-components:import'
      );
    });
  };
}
