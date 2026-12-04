import type { PartialName } from '@porsche-design-system/shared';
import type { Code, Paragraph } from 'mdast';
import { defineMarkdownComponent } from '../../../renderer/define';
import { getPartialUsage, type PartialUsageFramework } from './data';

export type PartialLocation = 'head' | 'body';

export type PartialParam = {
  key: string;
  value: string | string[];
};

export type PartialCall = {
  params: PartialParam[];
  comment?: string;
};

export type PartialDocsProps = {
  name: PartialName;
  /** Where the partial's output goes in the document. */
  location: PartialLocation;
  /** The calls to show, each with its output. */
  partialCalls: PartialCall[];
};

/** The info string of the fence of a usage: what most of it is written in, as it spans several files. */
const USAGE_LANGUAGES = {
  'vanilla-js': 'html',
  angular: 'ts',
  react: 'html',
  vue: 'ts',
  next: 'tsx',
} as const satisfies Record<PartialUsageFramework, string>;

const paragraph = (...children: Paragraph['children']): Paragraph => ({ type: 'paragraph', children });

/**
 * The usage and output of a partial, per framework.
 *
 * In Markdown, the usage for the framework being written, for React followed by the one for Next.js. The output is left
 * out: it holds hashed file names, which a project generates at build time and an agent must not copy.
 *
 * @example
 * ```html
 * <head>
 *   <%= require('@porsche-design-system/components-react/partials').getFontLinks() %>
 * </head>
 * ```
 *
 * The output of `getFontLinks()` contains hashed file names, which change with every release: generate it at build
 * time, as shown, and never copy it into your code.
 */
export const PartialDocs = defineMarkdownComponent<PartialDocsProps>(
  'PartialDocs',
  ({ name, location, partialCalls }, { framework }) => {
    const usage = getPartialUsage(name, location, partialCalls);
    const code = (key: PartialUsageFramework): Code => ({
      type: 'code',
      lang: USAGE_LANGUAGES[key],
      value: usage[key],
    });

    return [
      code(framework),
      ...(framework === 'react' ? [paragraph({ type: 'text', value: 'With Next.js:' }), code('next')] : []),
      paragraph(
        { type: 'text', value: 'The output of ' },
        { type: 'inlineCode', value: `${name}()` },
        {
          type: 'text',
          value:
            ' contains hashed file names, which change with every release: generate it at build time, as shown, and ' +
            'never copy it into your code.',
        }
      ),
    ];
  }
);
