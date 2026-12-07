import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Root } from 'mdast';
import type { MarkdownOptions, PageDocument } from './define';
import { jsx } from './jsx-runtime';
import { render } from './render';

const USAGE = 'Run Node with `--import tsx --import @porsche-design-system/docs-components/register`.';

export type PageMetadata = { title?: string; description?: string };

export type MdxModule = {
  default: () => unknown;
  metadata?: PageMetadata;
};

/**
 * Imports an MDX file. The process needs the Node hook (`register.mjs`), so that the file compiles against the Markdown
 * JSX runtime and every component it imports resolves to its Markdown implementation.
 */
export const importMdx = async (file: string): Promise<MdxModule> => {
  try {
    return await import(pathToFileURL(path.resolve(file)).href);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ERR_UNKNOWN_FILE_EXTENSION') {
      throw new Error(`Cannot import ${file}: the MDX hook is not registered. ${USAGE}`);
    }
    throw error;
  }
};

/** Renders an imported MDX file for one framework, with the documents it brings along, naming the file in any error. */
export const renderMdxModule = (
  file: string,
  mdxModule: MdxModule,
  options: MarkdownOptions
): { tree: Root; documents: PageDocument[] } => {
  try {
    return render(jsx(mdxModule.default, {}), options);
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error });
  }
};
