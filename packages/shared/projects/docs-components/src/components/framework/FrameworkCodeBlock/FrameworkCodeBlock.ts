import type { FrameworkRenderContext } from '@porsche-design-system/shared/models';
import { declareMarkdownComponent } from '../../../renderer/define';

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

/** Code that differs per framework. */
export const FrameworkCodeBlock = declareMarkdownComponent<FrameworkCodeBlockProps>('FrameworkCodeBlock');
