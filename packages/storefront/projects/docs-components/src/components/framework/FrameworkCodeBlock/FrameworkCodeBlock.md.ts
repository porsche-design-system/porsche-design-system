import { getFrameworkRenderContext } from '@porsche-design-system/shared/models';
import { defineMarkdownComponent } from '../../../renderer/define';
import { type FrameworkCodeBlockProps, normalizeCodeBlock } from './FrameworkCodeBlock.contract';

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
