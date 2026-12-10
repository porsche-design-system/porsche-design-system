import { type FrameworkRenderContext, getFrameworkRenderContext } from '@porsche-design-system/shared/models';
import { defineMarkdownComponent } from '../../../renderer/define';
import { normalizeCodeBlock } from './data';

/** The languages a code block can be highlighted as; in Markdown, the info string of its fence. */
export type CodeLanguage =
  | 'js'
  | 'javascript'
  | 'jsx'
  | 'ts'
  | 'typescript'
  | 'tsx'
  | 'diff'
  | 'json'
  | 'markdown'
  | 'text'
  | 'html'
  | 'xml'
  | 'scss'
  | 'css'
  | 'shell'
  | 'bash';

export type FrameworkCodeBlockProps = {
  language: CodeLanguage;
  /** Builds the code for a framework, e.g. ``({ componentPackageName }) => `npm install ${componentPackageName}` ``. */
  render: (context: FrameworkRenderContext) => string;
};

/**
 * Code that differs per framework.
 *
 * In Markdown, the code of the framework being written, as a code block in its language.
 *
 * @example
 * ```bash
 * npm install @porsche-design-system/components-react
 * ```
 */
export const FrameworkCodeBlock = defineMarkdownComponent<FrameworkCodeBlockProps>(
  'FrameworkCodeBlock',
  ({ language, render }, { framework }) => [
    { type: 'code', lang: language, value: normalizeCodeBlock(render(getFrameworkRenderContext(framework))) },
  ]
);
